"use client";

import {useEffect, useRef} from 'react';
import {X} from 'lucide-react';
import {canonicalVersion, formatMetric, type Catalog} from '../lib/results';
import {instanceId,methodIdentity} from '../lib/methods';
import {benchmarkHref} from '../lib/overview';
import {evaluationSource} from '../lib/evaluation-source';
import type {ComparisonRow} from '../lib/track-comparison';
import EvaluationSource from './evaluation-source';

type Props = {
  row: ComparisonRow; catalog: Catalog; t: (text:string)=>string;
  onChoose: (benchmark:string,provider:string)=>void; onClose: ()=>void;
};

export default function ProductDetails({row,catalog,t,onChoose,onClose}:Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  function isBackdrop(event: React.MouseEvent<HTMLDialogElement>) {
    const {left,right,top,bottom}=event.currentTarget.getBoundingClientRect();
    return event.target===event.currentTarget &&
      (event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom);
  }
  useEffect(()=>{dialog.current?.showModal();},[]);
  const cells = Object.values(row.results);
  return <dialog ref={dialog} className="method-dialog product-dialog" aria-labelledby="product-title" onClose={onClose}
    onPointerDown={event=>{pressedBackdrop.current=isBackdrop(event);}}
    onClick={event=>{if(pressedBackdrop.current && isBackdrop(event)) event.currentTarget.close();}}>
    <div className="dialog-heading"><h2 id="product-title">{row.name}</h2>
      <button autoFocus className="icon-button" aria-label={t('Close details')} onClick={()=>dialog.current?.close()}><X size={18}/></button>
    </div>
    <div className="method-identity">{t('Product ID')} · <code>{row.id}</code></div>
    {cells.some(cell=>cell.variants.length>1)&&<p>{t('Choose a configuration for each benchmark. The table and charts start with the first scored configuration in the catalog.')}</p>}
    {cells.map(({column,provider,variants})=>{
      const {info,snapshot,metric,benchmark}=column;
      const version=canonicalVersion(snapshot!.version);
      return <fieldset key={info.id} className="method-history">
        <legend><a href={`${benchmarkHref(info.id)}&version=${version}&metric=${metric.id}`}>{info.name} · {version}</a></legend>
        <span>{t(metric.label)}</span>
        <ul>{variants.map(item=>{
          const source=evaluationSource(snapshot!.id,item.id);
          const value=item.scores[metric.id];
          return <li key={item.id}>
            <label>
              {variants.length>1&&<input type="radio" name={info.id} checked={provider.id===item.id} disabled={typeof value!=='number'} onChange={()=>onChoose(info.id,item.id)}/>}
              <strong>{item.name.split(' · ').map(t).join(' · ')}</strong>
              <b>{formatMetric(value,metric.unit,metric.decimals)}</b>
            </label>
            <div>{t('Method ID')} · <code>{methodIdentity(catalog,item.id).id}</code></div>
            <div>{t('Test instance ID')} · <code>{instanceId(snapshot!.id,item.id)}</code></div>
            <div><a href={catalog.providerUrls[item.id]} target="_blank" rel="noreferrer">{t('project')}</a> · <a href={benchmark?.reportUrl??info.reportUrl} target="_blank" rel="noreferrer">{t('Evaluation report')}</a></div>
            {source&&<EvaluationSource source={source} t={t}/>}
          </li>;
        })}</ul>
      </fieldset>;
    })}
  </dialog>;
}
