import type {BenchmarkInfo} from '../lib/results';
import {outputLayers} from '../lib/overview';

const labels:Record<string,string> = {
  L1:'L1 · Search results', L2:'L2 · Supplemental text', L3:'L3 · Generated answers',
};

export default function LayerControl({benchmarks,layer,onLayer,t}:{
  benchmarks:BenchmarkInfo[]; layer:string; onLayer:(value:string)=>void; t:(text:string)=>string;
}) {
  const layers=outputLayers(benchmarks);
  if(layers.length<2)return null;
  return <div className="column-views layer-control" role="group" aria-label={t('Output layer')}>
    {layers.map(value=><button key={value} aria-pressed={layer===value} onClick={()=>onLayer(value)}>{t(labels[value]??value)}</button>)}
  </div>;
}
