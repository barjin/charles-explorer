import { useFetcher, useLocation, useNavigate, useParams, useSearchParams } from "@remix-run/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PiSpinner } from "react-icons/pi";
import * as d3 from 'd3';
import { MdClose } from "react-icons/md";
import { getFacultyColor } from "~/utils/colors";
import { stripTitles } from "~/utils/people";
import type { NetworkData, PersonNode, PublicationNode } from "~/routes/$category/network";
import { parsePackedId } from "~/routes/$category/$id";
import { GraphTooltip } from "./GraphTooltip";

type DataPoint = PersonNode & { coauthorships: number; textContent: string };

const MAX_NODES = 50;

/**
 * (Heavily) customized version of https://d3-graph-gallery.com/graph/donut_label.html
 */
export default function PieChart({ data, enterIds }: { data: NetworkData, enterIds: string[] }) {
    const svgContainer = useRef<HTMLElement>(null);
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const lastPathPart = location.pathname.split('/').pop();

    const d3Data = useRef<d3.Selection<any, any, any, any> | null>(null);
    const [tooltipData, setTooltipData] = useState<Parameters<typeof GraphTooltip>[0]>({ position: [0,0], data: null, visible: false});

    const [graphSearchQuery, setGraphQuery] = useState<string>('');

    const isCurrentNode = useCallback((d) => {
        return enterIds.includes(d.PERSON_ID) || enterIds.includes(d.PUBLICATION_ID);
    }, [enterIds]);

    const getCleanData = useCallback((data) => {
        const nodesById = new Map(data.nodes.map(x => [x.id, x]));
        const edges = data.edges.flatMap(x => [
            [x.source, x.target],
            [x.target, x.source],
        ]).reduce((acc, [source, target]) => {
            if(!acc.has(source)){
                acc.set(source, []);
            }
            acc.get(source).push(nodesById.get(target));
            return acc;
        }, new Map<string, any[]>());

        const filtered = data
            .nodes
            .filter(x => x.coauthorships > 0 && x.label === 'person' && !isCurrentNode(x))
            .map(x => ({
                ...x,
                textContent: edges?.get(x?.id).map(x => x?.TITLE).join(' '),
            }));

        const faculties = data.nodes
            .reduce((acc, x) => {
                x.faculties?.forEach(f => {
                    acc.set(f.id, (acc.get(f.id) ?? 0) + 1);
                });
                return acc;
            }, new Map<string, number>());

        const sorted = filtered.sort((a,b) => {
            if(searchParams.get('sort') === 'faculty'){
                return (faculties.get(b.faculties?.[0]?.id ?? 'unknown') ?? 0) - (faculties.get(a.faculties?.[0]?.id ?? 'unknown') ?? 0) || b.coauthorships - a.coauthorships;
            } else {
                return b.coauthorships - a.coauthorships;
            }
        });

        const truncated = sorted
            .reduce((acc, x, i) => {
                if(i === MAX_NODES){
                    acc.push({
                        id: 'other',
                        PERSON_NAME: 'Other',
                        coauthorships: 0,
                        textContent: '',
                    });
                }
                if(i < MAX_NODES){
                    acc.push(x);
                } else {
                    acc[acc.length - 1].coauthorships += x.coauthorships;
                }
                return acc;
            }, []);

        return [
            ...truncated, 
            ...Array(Math.max(0, MAX_NODES + 1 - filtered.length)).fill({
                id: 'empty',
                PERSON_NAME: '',
                coauthorships: 0,
                textContent: '',
            })
        ] as DataPoint[];
    }, [isCurrentNode]);

    const previousTweenData = useRef<{
        arcTweenPositions: { startAngle: number, endAngle: number }[],
        lineTweenPositions: { startAngle: number, endAngle: number }[],
    }>({ arcTweenPositions: [], lineTweenPositions: [] });


    useEffect(()=>{
        const width = svgContainer.current?.offsetWidth;
        const height = svgContainer.current?.offsetHeight;

        const radius = Math.min(width!, height!) / 2;

        if(!d3Data.current) {
            const svgOuter = d3.create("svg")
                    .attr("width", width!)
                    .attr("height", height!);

            svgOuter.append('defs')
                .append('pattern')
                .attr('id', 'diagonalHatch')
                .attr('patternUnits', 'userSpaceOnUse')
                .attr('width', 4)
                .attr('height', 4)
                .append('path')
                .attr('d', 'M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2')
                .attr('stroke', 'black')
                .attr('stroke-width', 1);
                
            d3Data.current = svgOuter.append("g")
                .attr("transform", `translate(${width!/2},${height!/2})`);
    
            if(svgContainer.current){
                if(svgContainer.current.firstChild){
                    svgContainer.current.removeChild(svgContainer.current.firstChild);
                }
                svgContainer.current.appendChild(svgOuter.node()!);
            } 
        }

        d3Data.current
            .selectAll('.title')
            .data(data.nodes.filter(x => isCurrentNode(x)).map(x => stripTitles(x.PERSON_NAME)))
            .join('text')
            .attr('class', 'title')
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'central')
            .attr('font-size', '1.5em')
                .attr('y', (d,i,a) => (i - a.length / 2) * 30 + 20)
                .text((d, i) => `${i!==0 ? '&': ''} ${d}`);

        const pie = d3.pie<any, DataPoint>()
            .value((d, i,_) => {
                return (!isCurrentNode(d)) ? Math.log(d.coauthorships + 1) : 0
            }).sort(null);

        const arc = d3.arc()
            .innerRadius(radius * 0.4)
            .outerRadius(radius * 0.6)
            .cornerRadius(2)
            .padAngle(0.007);

        const outerArc = d3.arc()
            .innerRadius(radius * 0.7)
            .outerRadius(radius * 0.7)

        const geometry = d3Data.current
            .selectAll('.slice-container')
            .data(pie(getCleanData(data)))
            .join('g')
            .attr('class', 'slice-container')
            .attr('id', d => d.data.id)
            .on("click", e => {
                setGraphQuery('');
                const data = e.target.__data__.data;
                if(data.PERSON_ID.includes('-')) {
                    return navigate(`/person/${[lastPathPart, `[${data.alternativeIds.join('|')}]`].join(',')}${location.search}`);
                } else {
                    return navigate(`/person/${data.PERSON_ID}${location.search}`);
                }
            })
            .on("contextmenu", e => {
                e.preventDefault();
                setGraphQuery('');
                const data = e.target.__data__.data;
                if(data.PERSON_ID.includes('-')) {
                    return navigate(`/person/${[lastPathPart, `[${data.alternativeIds.join('|')}]`].join(',')}${location.search}`);
                } else {
                    return navigate(`/person/${[lastPathPart, data.PERSON_ID].join(',')}${location.search}`);
                }
            });

        function arcTween(a: d3.Arc<any, DataPoint>) {
            const { arcTweenPositions } = previousTweenData.current;
            const startI = d3.interpolate(arcTweenPositions[a.index]?.startAngle ?? 0, a.startAngle); //<-- interpolate start to end
            const endI = d3.interpolate(arcTweenPositions[a.index]?.endAngle ?? 0, a.endAngle); //<-- interpolate end to end
            
            arcTweenPositions[a.index] = {...a};

            return function(t) {
                a.data.arcTweenPositions = { startAngle: startI(t), endAngle: endI(t) };

                return arc({
                    startAngle: startI(t),
                    endAngle: endI(t)
                } as any);
            };
        }

        const { width: containerWidth, height: containerHeight } = svgContainer.current?.getBoundingClientRect() ?? { x: 0, y: 0 };

        geometry
            .selectAll('.slice')
            .data(d => [d])
                .join('path')
                .attr('class', 'slice')
                .attr('id', d => d.data.id)
                .on('mouseenter', function(e) {
                    const centroid = outerArc.centroid(e.target.__data__);
                    const angle = e.target.__data__.startAngle + (e.target.__data__.endAngle - e.target.__data__.startAngle) / 2;

                    setTooltipData({
                        data: e.target.__data__.data,
                        position: [centroid[0] + (containerWidth ?? 0) / 2 , centroid[1] + (containerHeight ?? 0) / 2],
                        corner: angle < Math.PI ? angle < Math.PI / 2 ? 'bottom-left' : 'top-left' : angle < Math.PI * 1.5 ? 'top-right' : 'bottom-right',
                        visible: true,
                    });
                })
                .on('mouseleave', function (e) {
                    const centroid = outerArc.centroid(e.target.__data__);
                    const angle = e.target.__data__.startAngle + (e.target.__data__.endAngle - e.target.__data__.startAngle) / 2;

                    setTooltipData({ 
                        data: e.target.__data__.data,
                        position: [centroid[0] + (containerWidth ?? 0) / 2 , centroid[1] + (containerHeight ?? 0) / 2],
                        corner: angle < Math.PI ? angle < Math.PI / 2 ? 'top-left' : 'top-right' : angle < Math.PI * 1.5 ? 'bottom-right' : 'bottom-left',
                        visible: false 
                    });

                    d3.select(this)
                        .transition()
                        .duration(200)
                        .style('opacity', 0.7);
                })
                .on('mouseover', function(e) {
                    d3.select(this)
                        .transition()
                        .duration(200)
                        .style('opacity', 0.9);
                })
                .transition()
                .duration(1000)
                .attr('fill', d => d.data.id === 'other' 
                    ? '#ccc' 
                    : getFacultyColor(d.data.faculties?.[0]?.id ?? 'unknown'))
                .attrTween('d', arcTween)
                .style('opacity', d => d.data.id === 'empty' ? 0 : 0.7);

        geometry
            .selectAll('.label-line')
                .data(d => [d])
                .join('polyline')
                .attr('class', 'label-line')
                .attr("stroke", "black")
                .style("fill", "none")
                .attr("stroke-width", 1)
                .style('opacity', d => d.data.id === 'empty' ? 0 : 1)
                .style('pointer-events', 'none')
                .transition()
                .duration(1000)
                .attrTween('points', function(a) {
                    return function(t) {
                        const start = arc.centroid({ 
                            startAngle: a.data.arcTweenPositions?.startAngle ?? (Math.PI * 2), 
                            endAngle: a.data.arcTweenPositions?.endAngle ?? (Math.PI * 2) 
                        } as any);
                        
                        const end = outerArc.centroid({ 
                            startAngle: a.data.arcTweenPositions?.startAngle ?? (Math.PI * 2),
                            endAngle: a.data.arcTweenPositions?.endAngle ?? (Math.PI * 2)
                        } as any);
                        
                        return [start, end];
                    };
                });

        geometry
            .selectAll('.label-text')
                .data(d => [d])
                .join('text')
                .attr('class', 'label-text')
                .style('opacity', d => d.data.id === 'empty' ? 0 : 1)
                .attr('transform', function(d) {
                    const centroid = outerArc.centroid(d);
                    const midangle = d.startAngle + (d.endAngle - d.startAngle) / 2;
                    const pos = [centroid[0] * 1.05, centroid[1] - Math.cos(midangle) * 20];
                    return `translate(${pos})`;
                })
                .style('text-anchor', function(d) {
                    const midangle = d.startAngle + (d.endAngle - d.startAngle) / 2
                    return (midangle < Math.PI ? 'start' : 'end')
                })
                .attr('dominant-baseline', 'central')
                .attr('font-size', d => `${(Math.log(d.value + 1), 5) * 0.2}em`)
                .text(d => '')
                .transition()
                .style('opacity', 0)
                .on('end', function(d) {
                    d3.select(this)
                        .text(d => stripTitles(d.data.PERSON_NAME))
                        .transition()
                        .duration(500)
                        .style('opacity', 1);
                });


    }, [data, enterIds, getCleanData, isCurrentNode]);

    useEffect(() => {
        if(!d3Data.current){
            return;
        }

        d3Data.current
            .selectAll('.slice-container')
            .transition()
            .duration(200)
            .style('opacity', d => graphSearchQuery === '' 
                || d.data.PERSON_NAME.toLowerCase().includes(graphSearchQuery.toLowerCase()) 
                || d.data.textContent.toLowerCase().includes(graphSearchQuery.toLowerCase())
                ? 0.7 : 0.1);
            
    }, [enterIds, graphSearchQuery]);

    return (
        <div className="relative w-full h-full">
            <div className="absolute w-full flex flex-row items-center">
                <div
                    className="p-1 pl-2 m-4 ml-2 rounded-md shadow-md bg-white flex flex-row items-center"
                >
                    <input 
                        placeholder="Search for co-authors..."
                        className="border-none outline-none w-full bg-transparent"
                        onChange={(e) => setGraphQuery(e.target.value)}
                        value={graphSearchQuery}
                    />
                    <MdClose 
                        className="mr-1 cursor-pointer"
                        onClick={() => setGraphQuery('')}
                    />
                </div>
                <div className="flex flex-row items-center">
                    {
                        data.keywords
                        .filter((x,i,a) => a.findIndex(y => x.startsWith(y)) === i)
                        .map((keyword, i) => (
                            <span 
                                key={i} 
                                className="my-4 py-2 px-4 rounded-full shadow-md bg-blue-500 text-white font-semibold text-xs ml-2 cursor-pointer"
                                onClick={() => setGraphQuery(keyword)}
                            >
                                    {keyword}
                            </span>
                        ))
                    }
                </div>
                <div className="flex-1"></div>
                <div>
                    <span className="text-sm text-gray-500">Sort by:</span>
                    <select 
                        className="p-2 m-4 rounded-md shadow-md bg-white"
                        onChange={(e) => setSearchParams((p) => { p.set('sort', e.target.value); return p; })}
                        value={searchParams.get('sort') ?? 'global'}
                    >
                        <option value="global">Global author score</option>
                        <option value="faculty">Faculty score</option>
                    </select>
                </div>
            </div>
            <GraphTooltip 
                {...tooltipData}
            />
            <div
                className="w-full h-full z-0"
                ref={svgContainer}
            />
        </div>
    );
}

function countCoauthorships(data: NetworkData) : NetworkData & { nodes: ((PersonNode & { coauthorships: number }) | PublicationNode)[] } {
    const authorships: Map<string, number> = new Map();

    data.edges.forEach(edge => {
        authorships.set(edge.source, (authorships.get(edge.source) ?? 0) + 1);
        authorships.set(edge.target, (authorships.get(edge.target) ?? 0) + 1);
    });

    return {
        ...data,
        nodes: data.nodes.map(node => ({
            ...node,
            coauthorships: authorships.get(node.id) ?? 0,
        })),
    }
}

/**
 * Renders a social network view on entities and their relationships
 */
export function SunburstView() {
    const fetcher = useFetcher<NetworkData>();
    const params = useParams();
    const location = useLocation();
    const startIds = params.id?.split(',') as string[] ?? [];

    useEffect(() => {
        fetcher.load(`/person/network?id=${startIds.join('&id=')}`);
    }, [location.search, location.pathname]);

    return (            
        <div className="w-full h-full text-gray-700 relative">
            {
                !fetcher.data
                ? <></> 
                :
                <PieChart 
                    enterIds={startIds.flatMap(parsePackedId)}
                    data={countCoauthorships(fetcher.data)}
                />
            }
        </div>
    );
}