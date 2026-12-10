/* V27 Browserexport-Pruefung FIX. Nur Admin, keine Firebase-Schreibzugriffe. */
(() => {
  'use strict';
  if (document.body.dataset.mode !== 'admin') return;
  const $ = id => document.getElementById(id);
  const team = () => $('teamSelect')?.selectedOptions?.[0]?.textContent || '';
  const allowed = () => !/wbl/i.test(team()) && /dartarossa|big\s*six/i.test(team());
  let report = null;
  function inspect(root) {
    const found = [], seen = new WeakSet();
    function walk(obj, path, depth) {
      if (!obj || typeof obj !== 'object' || depth > 24 || found.length >= 2000 || seen.has(obj)) return;
      seen.add(obj);
      if (Array.isArray(obj)) return obj.forEach((x,i) => walk(x, `${path}[${i}]`, depth+1));
      const keys = Object.keys(obj);
      const metrics = keys.filter(k => /180|high.?finish|short.?game|checkout|bestleistung|maximum/i.test(k));
      if (metrics.length) found.push({path, identity:Object.fromEntries(keys.filter(k => /player|participant|name|match|round|day|spieltag|team/i.test(k)).map(k => [k,obj[k]])), values:Object.fromEntries(metrics.map(k => [k,obj[k]]))});
      for (const k of keys) walk(obj[k],path+'.'+k,depth+1);
    }
    walk(root,'$',0); return found;
  }
  function init() {
    const target = document.querySelector('#manage .manage-grid');
    if (!target || $('v27-highlight-import')) return;
    const panel = document.createElement('div');
    panel.id = 'v27-highlight-import'; panel.className = 'manage-card full adminOnly';
    panel.style.border = '2px solid #93c5fd';
    panel.innerHTML = `<h2>3K-Highlights aus Browserexport prüfen (V27 Test)</h2>
      <p class="hint">180er, Highfinishes und Shortgames. Nur zur Prüfung; keine Übernahme in Firebase.</p>
      <label for="v27-file">3K-JSON-Datei auswählen</label>
      <input id="v27-file" type="file" accept=".json,application/json" class="wide">
      <button id="v27-inspect" type="button" class="secondary wide">Browserexport auswerten</button>
      <p id="v27-status" class="hint" role="status" aria-live="polite">Noch keine Datei ausgewählt.</p>
      <div id="v27-results" class="scroll"></div>
      <button id="v27-download" type="button" class="wide" hidden>Prüfbericht herunterladen</button>`;
    // Wichtig: ZUERST einhaengen, DANN Elemente ueber document.getElementById suchen.
    target.appendChild(panel);
    const status = text => { $('v27-status').textContent = text; };
    const visible = () => { panel.hidden = !$('login')?.hidden || !allowed(); };
    $('v27-inspect').addEventListener('click', async () => {
      const file = $('v27-file').files?.[0];
      if (!allowed()) return status('Nur Dartarossa und Big Six sind vorgesehen.');
      if (!file) return status('Bitte eine JSON-Datei auswählen.');
      if (file.size > 15*1024*1024) return status('Datei zu groß (max. 15 MB).');
      try {
        const json = JSON.parse(await file.text());
        const key = /big\s*six/i.test(team()) ? 'bigSix' : 'dartarossa';
        const source = String(json?.key || json?.team || '').toLowerCase().replace(/[^a-z]/g,'');
        if (['bigsix','dartarossa'].includes(source) && source !== key.toLowerCase()) throw Error('Datei gehört zur anderen Mannschaft.');
        const candidates = inspect(json);
        report = {schema:'dartarossa-v27-inspection',team:key,file:file.name,createdAt:new Date().toISOString(),candidates};
        const table = document.createElement('table');
        const head = document.createElement('tr');
        ['Fundstelle','Spieler/Spiel','Highlight-Felder'].forEach(t => { const th=document.createElement('th');th.textContent=t;head.append(th); });
        table.append(head);
        candidates.slice(0,100).forEach(c => { const tr=document.createElement('tr');[c.path,JSON.stringify(c.identity),JSON.stringify(c.values)].forEach(s => {const td=document.createElement('td');td.textContent=s;tr.append(td);});table.append(tr); });
        $('v27-results').replaceChildren(table);
        $('v27-download').hidden = false;
        status(candidates.length ? `${candidates.length} mögliche Highlight-Datensätze gefunden. Keine Daten gespeichert.` : 'Keine Highlight-Felder erkannt. Keine Daten gespeichert.');
      } catch(e) {report=null;$('v27-results').replaceChildren();$('v27-download').hidden=true;status('Fehler: '+e.message);}
    });
    $('v27-download').addEventListener('click', () => {
      if (!report) return;
      const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='V27_3K_Highlights_Pruefbericht.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    $('teamSelect')?.addEventListener('change',visible);
    if ($('login')) new MutationObserver(visible).observe($('login'),{attributes:true,attributeFilter:['hidden']});
    visible();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
