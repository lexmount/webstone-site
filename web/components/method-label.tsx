import type { CSSProperties, ReactNode } from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { providerColors } from '../lib/presentation';

import type { Provider } from '../lib/results';

function splitMethod(name: string) {
  const separator = name.includes(' · ') ? ' · ' : ' + ';
  const [product,...parts] = name.split(separator);
  const detail = parts.join(separator);
  return {product, detail:/not disclosed/i.test(detail) ? '' : detail};
}

// Prefer the recorded execution mode over words such as "Cloud" in a product name.
export function methodCaption(provider: Provider, product: string, track: string, t: (text:string)=>string) {
  const {name, mode} = provider;
  const {detail} = splitMethod(name);
  const suffix = name.startsWith(product+' ') ? name.slice(product.length+1) : '';
  if (track === 'webfetch-api') {
    let deployment = '';
    if (mode === 'Hosted API') deployment = 'API';
    if (mode === 'Local') deployment = t('Local');
    return [deployment,detail].filter(Boolean).join(' · ');
  }
  if (track === 'captcha') return '';
  if (track === 'webextract') return t((detail || suffix).replace(/^Open source \/ /,''));
  if (track === 'websearch') return t(detail || name.split(' / ')[1] || '');
  if (track === 'browser-use' && name !== product && !suffix) return detail || name;
  if (/^(?:v?\d|nightly |Beta\b)/i.test(suffix)) return suffix.split(' · ').map(t).join(' · ');
  return t(detail);
}

function MethodLabel({name,t,children,caption}:{name:string;t:(text:string)=>string;children?:ReactNode;caption?:string}) {
  const {product,detail}=splitMethod(name);
  const subtitle=caption ?? t(detail);
  return <span className="provider-label" title={name}>
    <strong>{product}</strong>
    {subtitle&&<small>{subtitle}</small>}
    {children}
  </span>;
}

type CellProps = {
  id: string;
  name: string;
  caption?: string;
  project?: string;
  onOpen: () => void;
  children?: ReactNode;
  t: (text: string) => string;
};

export default function MethodCell({id,name,caption,project,onOpen,children,t}: CellProps) {
  const identity = <>
    <span className={`provider-mark ${id}`} style={{'--provider-color':providerColors[id] ?? '#64748b'} as CSSProperties} aria-hidden="true">{name[0]}</span>
    <MethodLabel name={name} caption={caption} t={t}>{children}</MethodLabel>
  </>;
  const action = project ? t('Method details') : t('Tested configurations');
  return <div className="provider-cell">
    {project && <a className="provider-name provider-link" href={project} target="_blank" rel="noopener noreferrer"
      aria-label={`${name} ${t('project')} (${t('opens in a new tab')})`}>
      {identity}<ArrowUpRight className="provider-external" size={12} aria-hidden="true"/>
    </a>}
    <button type="button" className={project ? 'method-open' : 'provider-name method-open'}
      aria-label={`${name} · ${action}`} aria-haspopup="dialog" onClick={onOpen}>
      {!project && identity}
      <ChevronRight size={15} aria-hidden="true"/>
    </button>
  </div>;
}
