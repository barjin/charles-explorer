import { type LoaderArgs } from "@remix-run/node";
import graph from 'neo4j-driver';
import type { Integer, Node as Neo4JNode, QueryResult, RecordShape } from 'neo4j-driver';
import { searchClient } from "~/connectors/solr.server";
import type { Person, Faculty } from "@prisma/client";
import { db } from "@charles-explorer/prisma";
import { parsePackedId } from "./$id/index";
import { normalizeName } from "~/utils/people";

type PersonId = string;
type PublicationId = string;

export interface PersonNode {
    id: PersonId,
    PERSON_ID: string,
    PERSON_NAME: string,
    faculties: Faculty[];
    type: Person['type'],
    label: 'person',
}

export interface PublicationNode {
    id: PublicationId,
    PUBLICATION_ID: string,
    TITLE: string,
    PUB_YEAR: number,
    label: 'publication',
}

interface AuthorEdge {
    type: 'author',
    source: PersonId,
    target: PublicationId,
}

type Node = PersonNode | PublicationNode;
type Edge = AuthorEdge;

export interface NetworkData {
    nodes: Node[];
    edges: Edge[];
    keywords: string[];
}

function getGroupQuery(ids: string[][]) {
    const singles = ids.filter(x => x.length === 1);
    const multis = ids.filter(x => x.length > 1);

    const query = singles.map(id => `match 
    (:person { PERSON_ID: "${id[0]}" })-->(pub)
with pub`).join('\n');

    const query2 = multis.map(id => `match 
    (a:person)-->(pub)
where a.PERSON_ID in ["${id?.join('", "')}"]
with pub`).join('\n');

    const query3 = `match
    p=(:person)--(pub)
    with project(p) as g
return g`;

    return [query, query2, query3].join('\n');
};

const driver = graph.driver(process.env.MEMGRAPH_URL ?? 'bolt://localhost:7687');
/**
 * Given a set of ids, returns a set of nodes and edges that represent the social network of the given ids
 * A social network of ids are an induced subgraph of the entire social network graph.
 * @param param0 
 * @returns 
 */
export async function loader({ request, params }: LoaderArgs): Promise<NetworkData> {
    const ids = new URL(request.url).searchParams.getAll('id');

    let retrievedGraph: QueryResult<RecordShape> = { records: [{ _fields: [{ nodes: [], edges: [] }] }] };
    let communities: Pick<QueryResult<RecordShape>,'records'> = { records: [] };

    const communityMap = new Map();

    if (ids.length === 0) {
        return {
            nodes: [],
            edges: [],
            keywords: [],
        }
    }

    if (ids.length === 1) {
        const retrievedGraphP = (async () => {
            const session = await driver.session({ defaultAccessMode: graph.session.READ });
            const result = await session.executeRead((tx) => 
                tx.run(`
                    match 
                        p=(origin:person {PERSON_ID: $personId})-->(pub)
                        with project(p) as ego_a
                    match 
                        p=(origin:person {PERSON_ID: $personId})-->(pub)<--(c)
                        with collections.union(project(p).nodes, ego_a.nodes) as nodes, collections.union(project(p).edges, ego_a.edges) as edges
                    return {nodes: nodes, edges: edges} as g;`, 
                    { personId: ids[0] }
                )
            );
            await session.close();
            return result;
        })();
        
        const communitiesP = (async () => {
            const session = await driver.session({ defaultAccessMode: graph.session.READ });
            const result = await session.executeRead((tx) => 
            tx.run(`
                match 
                p=((:person {PERSON_ID: $personId})-[*2]-())
                with project(p) as ego_subgraph
                    call community_detection.get_subgraph(ego_subgraph.nodes, ego_subgraph.edges)
                    yield node, community_id
                return node, community_id as community
                order by community_id;`, { personId: ids[0] }
                )
            );
            await session.close();
            return result;
        })();
    
        [retrievedGraph, communities] = await Promise.all([retrievedGraphP, communitiesP]);

        const communityArray = communities.records.map(x => ({node: (x.get('node') as Neo4JNode).elementId, community: (x.get('community') as Integer).toNumber()}));
    
        for (const { node, community } of communityArray) {
            communityMap.set(node, community);
        }
    } else {
        retrievedGraph = await (async () => {
            const session = await driver.session({ defaultAccessMode: graph.session.READ });
            const result = await session.executeRead((tx) => tx.run(getGroupQuery(ids.map(parsePackedId))));
            await session.close();
            return result;
        })();
    }


    const publicationTitles: string[] = [];
    const normalizedNametoPersonId = new Map<string, Neo4JNode[]>();
    const nodeIdentityMap = new Map<string, string>();

    retrievedGraph.records[0].get('g').nodes.forEach((node: Neo4JNode) => {
        if(!node.labels.includes('person')) return;

        const name = normalizeName(node.properties.PERSON_NAME);
        const personId = node.properties.PERSON_ID;

        if(normalizedNametoPersonId.has(name)) {
            normalizedNametoPersonId.get(name)!.push(node);
        } else {
            normalizedNametoPersonId.set(name, [node]);
        }
    });

    [...normalizedNametoPersonId.values()].forEach((nodes) => {
        nodes.forEach((node) => {
            nodeIdentityMap.set(node.elementId, nodes[0].elementId);
        });
    });

    const outGraph: NetworkData = {
        nodes: retrievedGraph.records[0]._fields[0].nodes.map((node: Neo4JNode) => {
            if(node.properties.TITLE) {
                publicationTitles.push(node.properties.TITLE);
            }

            if((nodeIdentityMap.get(node.elementId) ?? node.elementId) !== node.elementId) return false;

            const alternatives = normalizedNametoPersonId.get(normalizeName(node.properties.PERSON_NAME));
    
            return {
                ...node.properties,
                id: node.elementId,
                label: node.labels[0],
                alternativeIds: alternatives?.map(x => x.properties.PERSON_ID) ?? [],
                community: communityMap.get(node.elementId),
                PERSON_ID: alternatives?.find(x => !x.properties.PERSON_ID.includes('-'))?.properties.PERSON_ID ?? node.properties.PERSON_ID,
            }
        }).filter(x => x),
        edges: retrievedGraph.records[0]._fields[0].edges.map(edge => ({
            type: edge.type,
            source: nodeIdentityMap.get(edge.startNodeElementId),
            target: edge.endNodeElementId,
        })),
        keywords: [] as string[],
    };

    const peopleInNetwork = outGraph.nodes.filter(node => node.label === 'person') as PersonNode[];

    const enhancedPeople = await db.person.findMany({
        where: {
            id: {
                in: peopleInNetwork.map(person => person.PERSON_ID)
            }
        },
        select: {
            id: true,
            type: true,
            faculties: {
                select: {
                    id: true,
                    names: true,
                    abbreviations: true,
                }
            }
        }
    });

    for (const person of outGraph.nodes as PersonNode[]) {
        const enhancedPerson = enhancedPeople.find(p => p.id === person.PERSON_ID);

        if (enhancedPerson) {
            person.faculties = enhancedPerson.faculties;
            person.type = enhancedPerson.type;
        }
    }

    const keywords = await searchClient.getKeywords(publicationTitles.join(' '), { lang: 'en' });
    outGraph.keywords = [...keywords.slice(0, 3), ...keywords.slice(-3)].map((keyword, i) => keyword.value); 

    return outGraph;
}
