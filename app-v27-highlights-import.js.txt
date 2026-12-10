/* V27 test: safe browser-export inspection, no Firebase writes. */
(() => {
  'use strict';
  if (document.body.dataset.mode !== 'admin') return;
  const $ = id => document.getElementById(id);
  const team = () => $('teamSelect')?.selectedOptions?.[0]?.textContent || '';
  const eligible = () => /dartarossa|big\s*six/i.test(team()) && !/wbl/i.test(team());
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const panel = document.createElement('div');
  panel.id = 'v27-highlight-import';
  panel.className = 'manage-card full adminOnly';
  panel.hidden = true;
  panel.innerHTML = `<h2>3K-Highlights aus Browserexport prüfen (V27 Test)</h2>
    <p class="hint">180er, Highfinishes und Shortgames. Import nur für Dartarossa und Big Six. Noch keine automatische Übernahme in Firebase: erst wird die Zuordnung geprüft.</p>
    <label for="v27-export-file">3K-JSON-Datei aus dem Browser auswählen</label>
    <input id="v27-export-file" type="file" accept=".json,application/json" class="wide">
    <button id="v27-inspect" type="button" class="secondary wide">Browserexport auswerten</button>
    <p id="v27-status" role="status" aria-live="polite" class="hint">Es wurden noch keine Daten geladen.</p>
    <div id="v27-results" class="scroll"></div>
    <button id="v27-download" type="button" class="wide" hidden>Prüfbericht als JSON herunterladen</button>`;
  const style = document.createElement('style');
  style.textContent = '#v27-highlight-import{border:2px solid #93c5fd}#v27-highlight-import button{margin-top:10px}#v27-results table{min-width:520px}#v27-results td{overflow-wrap:anywhere}';
  document.head.appendChild(style);
  let report = null;
  const setStatus = text => { $('v27-status').textContent = text; };
  const collect = (root, max = 20000) => {
    const found = [], seen = new WeakSet();
    function walk(node, path, depth) {
      if (found.length >= max || depth > 24 || !node || typeof node !== 'object') return;
      if (seen.has(node)) return; seen.add(node);
      if (Array.isArray(node)) { node.forEach((v,i) => walk(v, `${path}[${i}]`, depth+1)); return; }
      const keys = Object.keys(node);
      const candidate = keys.filter(k => /180|high.?finish|short.?game|checkout|bestleistung|maximum/i.test(k));
      if (candidate.length) {
        const values = Object.fromEntries(candidate.map(k => [k,node[k]]));
        const identity = Object.fromEntries(keys.filter(k => /player|participant|name|match|round|day|spieltag|team/i.test(k)).map(k => [k,node[k]]));
        found.push({path, identity, values});
      }
      for (const k of keys) walk(node[k], `${path}.${k}`, depth+1);
    }
    walk(root,'$',0);
    return found;
  };
  const getText = value => { try { return JSON.stringify(value); } catch { return String(value); } };
  $('v27-inspect').addEventListener('click', async () => {
    const file = $('v27-export-file').files?.[0];
    if (!file) { setStatus('Bitte zuerst eine JSON-Datei auswählen.'); return; }
    if (!eligible()) { setStatus('Bitte Dartarossa oder Big Six auswählen. WBL ist ausgeschlossen.'); return; }
    if (file.size > 15 * 1024 * 1024) { setStatus('Datei zu groß (maximal 15 MB).'); return; }
    try {
      const data = JSON.parse(await file.text());
      const candidates = collect(data);
      const matches = (Array.isArray(data?.matches) ? data.matches : []).map(m => ({day:m.day,matchId:m.matchId}));
      const expectedTeam = /big\s*six/i.test(team()) ? 'bigSix' : 'dartarossa';
      const sourceTeam = String(data?.key || data?.team || '');
      if (sourceTeam && /^(dartarossa|bigsix|big-six)$/i.test(sourceTeam) && normalize(sourceTeam) !== normalize(expectedTeam)) throw new Error('Die Datei gehört zur anderen Mannschaft.');
      report = {schema:'dartarossa-v27-inspection',team:expectedTeam,fileName:file.name,createdAt:new Date().toISOString(),sourceEventId:data?.eventId ?? data?.event ?? null,matches,candidates};
      const box = $('v27-results'); box.replaceChildren();
      const table = document.createElement('table');
      const header = document.createElement('tr');
      for (const text of ['Fundstelle','Spieler / Spiel','Erkannte Felder']) { const th=document.createElement('th');th.textContent=text;header.append(th); }
      table.append(header);
      candidates.slice(0,150).forEach(c => { const tr=document.createElement('tr'); for(const v of [c.path,getText(c.identity),getText(c.values)]) { const td=document.createElement('td');td.textContent=v;tr.append(td); } table.append(tr); });
      box.append(table);
      $('v27-download').hidden = false;
      setStatus(candidates.length ? `${candidates.length} mögliche Highlight-Datensätze gefunden. Noch keine Zuordnung bestätigt und nichts gespeichert.` : 'Keine erkennbaren Highlight-Felder gefunden. Bitte den echten 3K-Browserexport prüfen lassen. Es wurde nichts gespeichert.');
    } catch(e) { report=null;$('v27-download').hidden=true;$('v27-results').replaceChildren();setStatus('Importprüfung fehlgeschlagen: '+e.message); }
  });
  $('v27-download').addEventListener('click', () => {
    if (!report) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='V27_3K_Highlights_Pruefbericht.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  function attach() {
    const container = document.querySelector('#manage .manage-grid');
    if (!container) return;
    container.append(panel);
    const login = $('login');
    const observer = new MutationObserver(() => { panel.hidden = !!login && !login.hidden || !eligible(); });
    if (login) observer.observe(login,{attributes:true,attributeFilter:['hidden']});
    const select=$('teamSelect');if(select) select.addEventListener('change',()=>{panel.hidden=!!login&&!login.hidden||!eligible();});
    panel.hidden=!!login&&!login.hidden||!eligible();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();
