// V24: Anzeige der AVG-Werte in Diagrammen optional, standardmaessig aus.
// Importiert keine Daten und aendert keine Berechnungen.
const CHART_IDS=['teamS','teamD','ps','pd','pt'];
const chartSelector=CHART_IDS.map(id=>'#'+id).join(',');
let showValues=false;
function updateChartLabels(svg){
  // Originaldiagramm: Spieltagszahlen stehen bei y=225, AVG-Zahlen an den Punkten.
  for(const text of svg.querySelectorAll('text')){
    const x=Number(text.getAttribute('x'));
    const y=Number(text.getAttribute('y'));
    const isValue=text.getAttribute('text-anchor')==='middle' && Number.isFinite(x) && x>=48 && Number.isFinite(y) && y!==225;
    if(isValue)text.style.display=showValues?'':'none';
  }
}
function refresh(){document.querySelectorAll(chartSelector).forEach(updateChartLabels)}
function addControl(section,firstChart){
  if(section.querySelector('.v24-chart-toggle'))return;
  const label=document.createElement('label');label.className='v24-chart-toggle';
  const input=document.createElement('input');input.type='checkbox';input.checked=false;
  input.setAttribute('aria-label','AVG-Werte in Diagrammen anzeigen');
  const span=document.createElement('span');span.textContent='AVG-Werte in Diagrammen anzeigen';
  label.append(input,span);
  const target=firstChart.closest('.panel')||firstChart;
  target.parentNode.insertBefore(label,target);
  input.addEventListener('change',()=>{
    showValues=input.checked;
    document.querySelectorAll('.v24-chart-toggle input').forEach(i=>i.checked=showValues);
    refresh();
  });
}
function init(){
  if(!document.getElementById('v24-chart-style')){
    const style=document.createElement('style');style.id='v24-chart-style';
    style.textContent='.v24-chart-toggle{display:flex;align-items:center;gap:8px;margin:10px 0;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;background:#f1f5f9;color:#334155;font-size:13px;font-weight:700;cursor:pointer}.v24-chart-toggle input{width:18px;height:18px;accent-color:#2563eb}.v24-chart-toggle:focus-within{outline:2px solid #2563eb;outline-offset:2px}@media(max-width:720px){.v24-chart-toggle{font-size:12px;padding:8px}}';
    document.head.appendChild(style);
  }
  const firstTeam=document.getElementById('teamS'),firstPlayer=document.getElementById('ps');
  if(firstTeam)addControl(firstTeam.closest('.section')||document.body,firstTeam);
  if(firstPlayer)addControl(firstPlayer.closest('.section')||document.body,firstPlayer);
  for(const svg of document.querySelectorAll(chartSelector)){
    new MutationObserver(()=>updateChartLabels(svg)).observe(svg,{childList:true});
  }
  refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
