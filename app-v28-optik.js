// Dartarossa V24: ausschließlich optischer Feinschliff.
// Die eingefrorene V23-Geschaeftslogik bleibt unveraendert eingebunden.
import './app-v28-core.js';
import './app-v24-diagramme.js';

const STYLE_ID = 'dartarossa-v24-optik';
const LEGEND_ID = 'dartarossa-v24-ranglegende';
const css = `
/* V24: gleiche Kartenhoehen und einheitliche Gruppen */
.stat-group{margin-block:10px;border-radius:14px}
.stat-group-title{font-size:clamp(13px,1.4vw,16px);font-weight:800;line-height:1.35;margin-bottom:8px}
.stat-group-grid{align-items:stretch}
.stat-group-grid>.card{height:100%;min-height:86px;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box}
.stat-group-grid>.card .hint{line-height:1.35}
.stat-group-grid>.card .big{line-height:1.25;overflow-wrap:anywhere}
/* V24: bessere Tabellenlesbarkeit */
#overviewPlayerTable table{border-collapse:collapse;width:100%}
#overviewPlayerTable tr:nth-child(even) td{background:#f4f7fb}
#overviewPlayerTable tr:nth-child(odd) td{background:#fff}
#overviewPlayerTable td{vertical-align:middle;padding-block:10px}
#overviewPlayerTable .rank-table td:nth-child(1),#overviewPlayerTable .rank-mobile td:nth-child(1),
#overviewPlayerTable .rank-table td:nth-child(2),#overviewPlayerTable .rank-mobile td:nth-child(2){text-align:center}
#overviewPlayerTable .rank-table td:nth-child(3),#overviewPlayerTable .rank-mobile td:nth-child(3){text-align:left}
#overviewPlayerTable .rank-table td:nth-child(6),#overviewPlayerTable .rank-mobile td:nth-child(6){text-align:right}
#overviewPlayerTable .rank-arrow{font-weight:900}
.v24-rank-legend{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:9px 10px;margin-top:8px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;color:#334155;font-size:12px}
.v24-rank-legend b{font-size:17px;vertical-align:middle}
.v24-rank-legend .up{color:#087f23}.v24-rank-legend .flat{color:#2563eb}.v24-rank-legend .down{color:#c1121f}
@media(max-width:720px){
 .stat-group{margin-block:7px;padding:8px}
 .stat-group-title{font-size:13px;margin-bottom:6px}
 .stat-group-grid>.card{min-height:75px}
 #overviewPlayerTable td{padding-block:10px}
 .v24-rank-legend{font-size:11px;gap:5px 10px}
}
@media(prefers-color-scheme:dark){
 .v24-rank-legend{background:#1e293b;color:#f1f5f9;border-color:#475569}
 .v24-rank-legend .up{color:#86efac}.v24-rank-legend .flat{color:#93c5fd}.v24-rank-legend .down{color:#fca5a5}
}
`;
function installV24Styles(){
  if(document.getElementById(STYLE_ID))return;
  const style=document.createElement('style');style.id=STYLE_ID;style.textContent=css;document.head.appendChild(style);
}
function installRankLegend(){
  const target=document.getElementById('overviewPlayerTable');
  if(!target||document.getElementById(LEGEND_ID))return;
  const legend=document.createElement('div');legend.id=LEGEND_ID;legend.className='v24-rank-legend';
  legend.setAttribute('aria-label','Erklaerung der Rangveraenderung');
  legend.innerHTML='<span><b class="up">↑</b> Aufstieg ab 2</span><span><b class="up">↗</b> Aufstieg um 1</span><span><b class="flat">→</b> unverändert</span><span><b class="down">↘</b> Abstieg um 1</span><span><b class="down">↓</b> Abstieg ab 2</span>';
  target.insertAdjacentElement('afterend',legend);
}
function init(){installV24Styles();installRankLegend()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
