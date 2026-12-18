"use client";

import { MethodTags } from "./method-label";
import { useId, useState } from "react";
import ChartSwitch, {type ChartView} from "./chart-switch";
import MethodSelector, { methodColor } from "./method-selector";
import MetricSelector from "./metric-selector";
import { radarAxes, type Axis } from "../lib/radar";
import { sortProviders, type Benchmark, type Provider } from "../lib/results";

type Props = { benchmark: Benchmark; t: (text:string)=>string; overview?: boolean; chartAxes?: Axis[]; colors?: Record<string,string> };
const radius = 123;

export default function Insights({benchmark,t,overview,chartAxes,colors}: Props) {
  const [preferred,setPreferred]=useState<ChartView>("radar");
  const [customHidden,setHidden]=useState<string[] | null>(null);
  const sectionId=useId();
  const [selectedMetrics, setSelectedMetrics] = useState<string[] | null>(null);
  const descriptionId = useId();
  const availableAxes=(chartAxes ?? radarAxes(benchmark)).map(axis=>({
    ...axis,label:axis.label.split(" · ").map(t).join(" · "),
  }));
  const defaultIds = availableAxes.filter(axis => axis.defaultSelected).map(axis => axis.id);
  const selectedIds = selectedMetrics?.filter(id=>availableAxes.some(axis=>axis.id===id)) ?? defaultIds;
  const axes = availableAxes.filter(axis => selectedIds.includes(axis.id));
  const primary = benchmark.metrics.find(metric => metric.id === benchmark.primaryMetric);
  if (!primary || !benchmark.providers.length || availableAxes.length === 0) return null;

  const ordered = overview ? benchmark.providers : sortProviders(benchmark.providers, primary.id, primary.direction);
  const rows = ordered.map(provider=>({provider,values:axes.map(axis=>axis.value(provider))}));
  const name = (provider: Provider) => provider.name.split(" · ").map(t).join(" · ");
  const palette = colors ?? Object.fromEntries(rows.map(({provider},i)=>[provider.id,methodColor(i)]));

  const canRadar = axes.length>=3;
  const radar = preferred==="radar" && canRadar;
  const primaryOnly = overview && availableAxes.every(axis=>benchmark.metrics.some(metric=>metric.id===axis.id));
  const completeOnly = primaryOnly && radar;
  const providers = completeOnly ? rows.filter(row=>row.values.every(value=>value!==null)) : rows;
  const hidden = customHidden ?? (radar ? providers.slice(3).map(row=>row.provider.id) : []);
  const visible = providers.filter(({provider})=>!hidden.includes(provider.id));
  const labels = axes;
  const series = visible.map(({provider,values})=>({
    id:provider.id, color:palette[provider.id], values,
    label:[name(provider),...axes.map(axis=>axis.label+": "+axis.display(provider))].join(" · "),
  }));

  function point(index: number, distance: number) {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / labels.length;
    return [Math.cos(angle) * distance, Math.sin(angle) * distance];
  }
  const ring = (level: number) => labels.map((_, index) => point(index, radius * level).join(",")).join(" ");
  let status;
  if (completeOnly && !providers.length) status = t("No products have scores for all selected dimensions.");
  else if (!visible.length) status = t(overview ? "Select a product to show its results." : "Select a method to show its results.");

  function renderChart() {
    if (radar) return (<svg viewBox="-285 -188 570 376" role="img" aria-label={t("Capability profile")} aria-describedby={descriptionId}>
          <desc id={descriptionId}>{series.map(item=>item.label).join(". ")}</desc>
          {[.25, .5, .75, 1].map(level => <g key={level}>
            <polygon points={ring(level)} className="radar-grid" />
            <text x="5" y={-radius * level + 12} className="radar-tick">{level * 100}</text>
          </g>)}
          {labels.map((axis, index) => {
            const [x, y] = point(index, radius);
            const [labelX, labelY] = point(index, radius + 25);
            const lines=axis.label.split(" · ").flatMap(part=>{
              const words=part.split(" ");
              if (part.length<=14 || words.length===1) return [part];
              const split=Math.ceil(words.length/2);
              return [words.slice(0,split).join(" "),words.slice(split).join(" ")];
            });
            let anchor: "middle" | "start" | "end" = "middle";
            if (labelX > 10) anchor = "start";
            if (labelX < -10) anchor = "end";
            return <g key={axis.id}>
              <line x1="0" y1="0" x2={x} y2={y} className="radar-axis" />
              <title>{axis.label}</title>
              <text x={labelX} y={labelY + (anchor==="middle" && labelY>0 ? 8 : 0)} textAnchor={anchor} className="radar-label">
                {lines.map((line, i) => <tspan key={i} x={labelX} dy={i === 0 ? -(lines.length-1)*8 : 16}>{line}</tspan>)}
              </text>
            </g>;
          })}
          {series.map(({id,color,label,values}) => {
            const locations = values.map((value, i) => value && point(i, value[0] * radius));
            const isExact = values.map(value => value !== null && value[0] === value[1]);
            const complete = isExact.every(Boolean);
            return <g key={id} className="radar-series" style={{ color }}
              tabIndex={0} aria-label={label}>
              <title>{label}</title>
              {complete && values.length >= 3 && <polygon className="radar-shape" points={locations.join(" ")} />}
              {locations.map((location, i) => {
                if (!location) return null;
                const nextIndex = (i + 1) % locations.length;
                const next = locations[nextIndex];
                const [x, y] = location;
                const bounds = values[i]!;
                const [upperX, upperY] = point(i, bounds[1] * radius);
                return <g key={labels[i].id}>
                  {!complete && isExact[i] && isExact[nextIndex] && next && <line className="radar-edge" x1={x} y1={y} x2={next[0]} y2={next[1]} />}
                  {bounds[0] !== bounds[1] && <>
                    <line className="radar-range" x1={x} y1={y} x2={upperX} y2={upperY} />
                    <circle className="radar-dot" cx={upperX} cy={upperY} r="2.5" />
                  </>}
                  <circle className="radar-dot" cx={x} cy={y} r="2.5" />
                </g>;
              })}
            </g>;
          })}
        </svg>);
    if (axes.length > 0) {
      const grouped = visible.length>0 && visible.length<=3 && axes.length>1 &&
        visible.every(row=>row.values.every(value=>value!==null));
      return <div className="quality-comparison" role="group" aria-label={t("Results comparison")} data-grouped={grouped} data-dense={visible.length>5 && axes.length>1}>
        {grouped && <div className="bar-key" aria-hidden="true">{visible.map(({provider}) =>
          <span key={provider.id}><i style={{background:palette[provider.id]}}/>{name(provider)}<MethodTags tags={provider.tags} t={t}/></span>)}</div>}
        <div className="quality-scale" aria-hidden="true"><span/><span className="quality-ticks">
          {[0,25,50,75,100].map(tick=><span key={tick}>{tick}</span>)}
        </span></div>
        {axes.map((axis,index) => {
          const rows = visible.filter(row=>!overview || row.values[index]!==null);
          if (!grouped) rows.sort((a,b)=>(b.values[index]?.[0] ?? -1)-(a.values[index]?.[0] ?? -1));
          return <section key={axis.id} aria-label={axis.label}>
            <h3>{axis.label}</h3>
            <div className="bar-values">
              {rows.map(({provider,values}) => {
                const score = values[index]?.[0];
                const label = name(provider);
                const value = axis.display(provider);
                return <div className="quality-series" key={provider.id} title={label+" · "+value}>
                  <span className={grouped ? "sr-only" : undefined}><span className="series-name">{label}</span>{!grouped && <MethodTags tags={provider.tags} t={t}/>}</span>
                  <div className="quality-bar">{score!==undefined && <i style={{background:palette[provider.id],width:Math.max(0,Math.min(1,score))*100+"%"}}/>}</div>
                  <strong>{value}</strong>
                </div>;
              })}
              {visible.length>0 && !rows.length && <span>—</span>}
            </div>
          </section>;
        })}
      </div>;
    }
    return <p className="chart-empty" role="status">{t("Select at least one metric.")}</p>;
  }

  let caption = "Quality score (% of maximum)";
  if (completeOnly) caption = "Only products with scores for all selected benchmarks appear.";
  else if (axes.some(axis=>axis.resource)) caption = "Higher is better on every axis. Lower time, memory and measured cost score higher relative to the best result.";
  const title = t("Results comparison");
  const coverage = primaryOnly ? Object.fromEntries(rows.map(({provider,values})=>
    [provider.id,values.filter(v=>v!==null).length+"/"+axes.length])) : undefined;
  return <section id="charts" className={overview?"insights-section overview-comparisons":"insights-section"} aria-labelledby={sectionId}>
    <ChartSwitch view={radar?"radar":"bars"} canRadar={canRadar} t={t}
      onChange={setPreferred}/>
    <div className="radar-heading">
      <h2 id={sectionId}>{title}</h2>
      {(!overview || availableAxes.length>1) && <MetricSelector label={primaryOnly?"Benchmarks":"Chart metrics"} options={availableAxes} selectedIds={selectedIds}
        requiredIds={overview && selectedIds.length===1 ? selectedIds : []} defaultIds={defaultIds} onChange={setSelectedMetrics} t={t} />}
    </div>
    <div className="radar-layout">
    <MethodSelector products={overview} providers={providers.map(item=>item.provider)} hidden={hidden} onChange={setHidden} t={t}
      colors={palette} coverage={coverage}/>
    <figure className="radar-figure">
      <div className="radar-scroll" tabIndex={0} role="region" aria-label={radar ? t("Capability profile") : title}>
        {renderChart()}
      </div>
      {status && <p role="status">{status}</p>}
      <figcaption>{t(caption)}</figcaption>
    </figure>
    </div>
  </section>;
}
