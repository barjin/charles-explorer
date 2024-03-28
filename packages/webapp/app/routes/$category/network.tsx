import { type LoaderArgs } from "@remix-run/node";
import graph from 'neo4j-driver';
import type { Integer, Node, QueryResult, RecordShape } from 'neo4j-driver';
import { searchClient } from "~/connectors/solr.server";


const driver = graph.driver(process.env.MEMGRAPH_URL ?? 'bolt://localhost:7687');
/**
 * Given a set of ids, returns a set of nodes and edges that represent the social network of the given ids
 * A social network of ids are an induced subgraph of the entire social network graph.
 * @param param0 
 * @returns 
 */
export async function loader({ request, params }: LoaderArgs): Promise<any> {
    const ids = new URL(request.url).searchParams.getAll('id');

    let retrievedGraph: QueryResult<RecordShape> = { records: [{ _fields: [{ nodes: [], edges: [] }] }] };
    let identities: QueryResult<RecordShape> = { records: [] };
    let communities: QueryResult<RecordShape> = { records: [] };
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
        
        const identitiesP = (async () => {
            const session = await driver.session({ defaultAccessMode: graph.session.READ });
            const result = await session.executeRead((tx) => 
            tx.run(`
                match 
                    (origin:person {PERSON_ID: $personId})-->(pub)<--(c)
                with 
                    reduce(
                    accumulator = "", 
                    variable IN collections.sort(
                        collections.remove_all(
                        split(
                            toLower(coalesce(c.PERSON_NAME, "")), 
                            ' '), 
                        [ "doc.", "ph.d.", "phd", "rndr.", "mgr.", "prof.", "csc.", "ing.", "m.sc.", "mudr.", "dipl.-inform.", "dipl.-ing.", "bc.", "drsc."]
                        )
                    ) | accumulator + " " + variable
                    ) as name_normalized, 
                    MIN(c.PERSON_NAME) as name,
                    collect(DISTINCT c.PERSON_ID) as ids, 
                    collect(DISTINCT c) as nodes,
                    count(pub) as common_pub_count
                return name_normalized, name, ids, common_pub_count, nodes
                order by common_pub_count desc;`, 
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
    
        [retrievedGraph, identities, communities] = await Promise.all([retrievedGraphP, identitiesP, communitiesP]);

    
        const communityArray = communities.records.map(x => ({node: (x.get('node') as Node).elementId, community: (x.get('community') as Integer).toNumber()}));
    
        for (const { node, community } of communityArray) {
            communityMap.set(node, community);
        }
    } else {
        const people = await (async () => {
            const session = await driver.session({ defaultAccessMode: graph.session.READ });
            const result = await session.executeRead((tx) => 
                tx.run(`
                    match 
                        p=(a:person)
                    where
                        // this takes a lot of time - the index is not used
                        a.PERSON_ID in $personIds 
                    with project(p) as group_graph
                    return group_graph
                `
                , { personIds: ids })
            );
            await session.close();
            return result;
        })();

        const inducedPublications = await (async () => {
            const session = await driver.session({ defaultAccessMode: graph.session.READ });
            const result = await session.executeRead((tx) => 
                tx.run(`
                    call { // get the people
                        match 
                            (a:person)
                            where
                            // this takes a lot of time - the index is not used
                            a.PERSON_ID in $personIds 
                            with collect(a) as group
                        return group
                    }
                    with group
                    match p=(a:person)-[x]->(pub:publication)<-[y]-(b:person)
                    where a in group and b in group
                    with project(p) as induced_pub_graph
                    return induced_pub_graph;
                `
                , { personIds: ids })
            );
            await session.close();
            return result;
        })();
        
        retrievedGraph.records[0]._fields[0].nodes = [...people.records[0]._fields[0].nodes, ...inducedPublications.records[0]._fields[0].nodes];
        retrievedGraph.records[0]._fields[0].edges = inducedPublications.records[0]._fields[0].edges;
    }

    const nodeIdentityMap = new Map<string, string>();
    const publicationTitles: string[] = [];

    const outGraph: any = {
        nodes: retrievedGraph.records[0]._fields[0].nodes.map((node: Node) => {
            const identity = identities.records.find(r => r.get('nodes').some((x: Node) => x.identity.toNumber() === node.identity.toNumber()));

            if(node.properties.TITLE) {
                publicationTitles.push(node.properties.TITLE);
            }

            if(nodeIdentityMap.has(node.elementId)) return false;
    
            identity?.get("nodes")?.forEach((alternative: Node) => {
                nodeIdentityMap.set(alternative.elementId, node.elementId);
            });

            nodeIdentityMap.set(node.elementId, node.elementId);
    
            return {
                ...node.properties,
                id: node.elementId,
                label: node.labels[0],
                alternativeIds: identity?.get("ids"),
                community: communityMap.get(node.elementId),
            }
        }).filter(x => x),
        edges: retrievedGraph.records[0]._fields[0].edges.map(edge => ({
            type: edge.type,
            source: nodeIdentityMap.get(edge.startNodeElementId),
            target: edge.endNodeElementId,
        })),
    };

    const keywords = await searchClient.getKeywords(publicationTitles.join(' '), { lang: 'en' });
    outGraph.keywords = [...keywords.slice(0, 3), ...keywords.slice(-3)].map((keyword, i) => keyword.value); 

    return outGraph;
}
