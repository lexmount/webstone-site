import {useState} from "react";
import {ChartNoAxesColumn} from "lucide-react";
import ResultDialog from "./result-dialog";
import type {Benchmark} from "../lib/results";
import {datasetProfile} from "../lib/dataset-profile";

type Props = {benchmark: Benchmark; edition: string; version: string; t: (text:string)=>string};

export default function DatasetStats({benchmark, edition, version, t}: Props) {
  const [open,setOpen] = useState(false);
  const reported = benchmark.comparisonMode === "reported";
  const pages = benchmark.metricSamples?.pageAllCorrect?.sampleCount;
  const hasPages = pages !== null && pages !== undefined;
  const label = reported ? "Tasks in the report" : "Samples";
  return <>
    <button type="button" className="stats-open" aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      <ChartNoAxesColumn size={15} aria-hidden="true"/>{t("Dataset statistics")}
    </button>
    {open && <ResultDialog className="example-dialog dataset-stats" title={t("Dataset statistics")}
      closeLabel={t("Close statistics")} onClose={()=>setOpen(false)}>
      <p>{benchmark.name} · {version}</p>
        <dl>
          <div><dt>{t(hasPages ? "Queries" : label)}</dt><dd data-count={benchmark.taskCount ?? "unknown"}>{benchmark.taskCount?.toLocaleString() ?? t("Not disclosed in the source")}</dd></div>
          {hasPages && <div><dt>{t("Pages")}</dt><dd>{pages}</dd></div>}
          <div><dt>{t("Methods")}</dt><dd>{benchmark.providerCount}</dd></div>
        </dl>
        {reported && <p>{t("Task sets and scoring rules vary by source.")}</p>}
        {datasetProfile(benchmark,edition).map(group=><section key={group.title}>
          <h3>{t(group.title)}{group.total && <span> · {group.total.toLocaleString()}</span>}</h3>
          {group.rows.map(([name,value])=>{
            const share=group.total ? 100*value/group.total : null;
            return <div className="stat-row" key={name}>
              <span>{t(name)}</span>
              {share !== null && <span className="stat-track" aria-hidden="true"><i style={{width:share+"%"}}/></span>}
              <strong>{value.toLocaleString()}</strong>
              {share !== null && <span>{share.toFixed(1)}%</span>}
            </div>;
          })}
          {group.source && <a href={group.source} target="_blank" rel="noreferrer">{t("View source data")} ↗</a>}
        </section>)}
    </ResultDialog>}
  </>;
}
