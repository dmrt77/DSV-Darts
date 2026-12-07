/* Dartarossa V26: read-only league AVG ranking, independent of Firebase and the app's render cycle. */
(() => {
  'use strict';
  const paths = { dartarossa: './data/3k-sync.json', bigsix: './data/3k-sync-big-six.json' };
  const el = id => document.getElementById(id);
  const panel = el('v26-league-avg');
  if (!panel) return;
  const body = el('v26-league-avg-body');
  const note = el('v26-league-avg-note');
  const fmt = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const parse = v => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(typeof v === 'string' ? v.replace(',', '.') : v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const key = () => {
    const select = el('teamSelect');
    const label = ((select?.selectedOptions?.[0]?.textContent || '') + ' ' + (el('teamName')?.textContent || '')).toLowerCase();
    if (/wbl/.test(label)) return null;
    if (/big\s*six/.test(label)) return 'bigsix';
    if (/dartarossa/.test(label)) return 'dartarossa';
    return null;
  };
  const row = (name, avg, pos, own) => {
    const tr = document.createElement('tr');
    if (own) { tr.style.background = '#dbeafe'; tr.style.fontWeight = '800'; }
    for (const value of [String(pos), name, fmt(avg)]) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    }
    tr.lastChild.style.textAlign = 'right';
    return tr;
  };
  let generation = 0;
  async function update() {
    const mine = key();
    const current = ++generation;
    panel.hidden = false;
    if (!mine) {
      body.replaceChildren();
      note.textContent = 'Bitte Dartarossa oder Big Six auswählen. Für WBL ist keine 3K-Liga-AVG-Tabelle vorgesehen.';
      return;
    }
    body.replaceChildren();
    note.textContent = 'Lade Liga-AVG aus den vorhandenen 3K-Daten …';
    try {
      const response = await fetch(paths[mine] + '?ligaavg=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (current !== generation) return;
      const league = Array.isArray(data.leagueTeams) ? data.leagueTeams : [];
      const teams = new Map();
      for (const t of league) {
        const name = String(t.name || t.teamName || t.displayName || '').trim();
        const avg = parse(t.seasonAvg ?? t.avg ?? t.average);
        if (name && avg !== null) teams.set(name.toLocaleLowerCase('de-DE'), { name, avg });
      }
      const ownName = String(data.teamName || '').trim();
      const ownAvg = parse(data.seasonAvg);
      if (ownName && ownAvg !== null) teams.set(ownName.toLocaleLowerCase('de-DE'), { name: ownName, avg: ownAvg });
      const ordered = [...teams.values()].sort((a, b) => b.avg - a.avg || a.name.localeCompare(b.name, 'de'));
      ordered.forEach((t, i) => body.appendChild(row(t.name, t.avg, i + 1, ownName && t.name.toLocaleLowerCase('de-DE') === ownName.toLocaleLowerCase('de-DE'))));
      if (!ordered.length) note.textContent = 'Keine Liga-AVG-Werte in den synchronisierten 3K-Daten vorhanden.';
      else note.textContent = ordered.length + ' Mannschaften mit verfügbaren Saison-AVG-Werten, absteigend sortiert.' + (ordered.length !== 10 ? ' Die 3K-Datei enthält derzeit nicht für alle 10 Mannschaften verwertbare Werte.' : '');
    } catch (err) {
      if (current !== generation) return;
      note.textContent = 'Liga-AVG konnte nicht geladen werden: ' + err.message;
    }
  }
  el('teamSelect')?.addEventListener('change', () => setTimeout(update, 100));
  if (document.body.dataset.mode === 'admin') {
    document.addEventListener('click', event => {
      if (event.target.closest('#v26-league-avg-reload')) {
        event.preventDefault();
        update();
      }
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  // Die Mannschaftsliste wird asynchron aus Firebase aufgebaut.
  // Deshalb nicht nur einmal nach 900 ms prüfen.
  const select = el('teamSelect');
  if (select) new MutationObserver(() => setTimeout(update, 100)).observe(select, { childList: true, subtree: true });
  const name = el('teamName');
  if (name) new MutationObserver(() => setTimeout(update, 100)).observe(name, { childList: true, characterData: true, subtree: true });
  setTimeout(update, 900);
  setTimeout(update, 3000);
})();
