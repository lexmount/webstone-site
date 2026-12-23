import {useId} from 'react';
import {ChartColumn, Radar} from 'lucide-react';

export type ChartView = 'bars' | 'radar';

export default function ChartSwitch({view,canRadar,onChange,t}:{
  view:ChartView; canRadar:boolean; onChange:(view:ChartView)=>void; t:(text:string)=>string;
}) {
  const hint=useId();
  return <div className="column-views chart-switch" role="group" aria-label={t('Chart view')}>
    <button aria-pressed={view==='radar'} disabled={!canRadar} aria-describedby={canRadar?undefined:hint}
      onClick={()=>onChange('radar')}><Radar size={15} aria-hidden="true"/>{t('Radar')}</button>
    <button aria-pressed={view==='bars'} onClick={()=>onChange('bars')}><ChartColumn size={15} aria-hidden="true"/>{t('Bar charts')}</button>
    {!canRadar&&<span id={hint}>{t('Radar needs at least three comparable metrics.')}</span>}
  </div>;
}
