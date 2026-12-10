/* Dartarossa V27 TEST: 3K browser export preview, no Firebase writes. */
(() => {
 'use strict';
 if (document.body.dataset.mode !== 'admin') return;
 const $ = id => document.getElementById(id);
 const selectedTeam = () => $('teamSelect')?.selectedOptions?.[0]?.textContent || '';
 const teamKey = () => /big\s*six/i.test(selectedTeam()) ? 'bigSix' : /dartarossa/i.test(selectedTeam()) && !/wbl/i.test(selectedTeam()) ? 'dartarossa' : '';
 const clean = s => String(s||'').trim();
 const formatName = p => clean(p?.firstnameLastname || p?.displayName || (p?.firstname && p?.name ? p.firstname+' '+p.name : ''));
 const parse = (items, day, matchId, eventId, team) => {
   if (!Array.isArray(items)) throw Error('Die Datei muss ein JSON-Array mit 3K-Bestleistungen enthalten.');
   const seen = new Set(), rows = [], excluded = [], warnings = [];
   for (const r of items) {
     if (!r || typeof r !== 'object') continue;
     const id = String(r.id ?? '');
     if (id && seen.has(id)) { warnings.push('Doppelte Bestleistungs-ID: '+id); continue; }
     if (id) seen.add(id);
     const sourceTeam = clean(r.team?.name);
     const sourceId = Number(r.team?.id);
     const ours = team === 'dartarossa' ? sourceId === 2341 || /dartarossa/i.test(sourceTeam) : /big\s*six/i.test(sourceTeam);
     if (!ours) { excluded.push({id,team:sourceTeam}); continue; }
     const type = clean(r.performanceTypeCd).toUpperCase();
     if (!['HS','HF','SG','SGD'].includes(type)) {warnings.push('Unbekannter Typ '+type+' bei ID '+id);continue;}
     const count = Number(r.count), value = Number(r.value);
     if (!Number.isSafeInteger(count) || count < 1 || count > 100 || !Number.isFinite(value) || value < 0) {warnings.push('Ungueltiger Wert bei ID '+id);continue;}
     const players = [...new Set((r.performancePlayers || []).map(x => formatName(x?.player)).filter(Boolean))];
     const participant = clean(r.participant?.displayName);
     if (!players.length) {warnings.push('Spieler fehlt bei ID '+id);continue;}
     if (type === 'HS' && value !== 180) {warnings.push('HS ohne 180 bei ID '+id);continue;}
     if (['HF','SG','SGD'].includes(type) && value === 0) {warnings.push('Wert fehlt bei ID '+id);continue;}
     const doubles = type === 'SGD' || participant.includes('&');
     const label = type === 'HS' ? '180er' : type === 'HF' ? 'Highfinish' : doubles ? 'Shortgame Doppel' : 'Shortgame Einzel';
     // Doubles: one performance per record; do not credit both players as individual results.
     rows.push({performanceId:id,team:sourceTeam,teamId:sourceId,day,matchId,eventId,type,label,count,value,players,participant,doubles,needsReview:doubles && players.length < 2});
   }
   return {schema:'dartarossa-v27-highlights-preview',team,day,matchId,eventId,rows,excluded,warnings};
 };
 function init() {
   const target = document.querySelector('#manage .manage-grid');
   if (!target || $('v27-highlight-import')) return;
   const panel=document.createElement('section'); panel.id='v27-highlight-import';panel.className='manage-card full adminOnly';
   panel.style.border='2px solid #93c5fd';
   panel.innerHTML=`<h2>3K-Highlights importieren (V27 Test)</h2>
   <p class="hint">Browserexport prüfen und Spieltag zuordnen. Noch keine Firebase-Speicherung.</p>
   <label for="v27-match">3K-Match-ID</label><input id="v27-match" type="number" min="1" step="1" value="833830" class="wide">
   <label for="v27-day">Spieltag</label><input id="v27-day" type="number" min="1" max="99" step="1" value="7" class="wide">
   <label for="v27-event">Event-ID</label><input id="v27-event" type="number" min="1" step="1" value="6637" class="wide">
   <label for="v27-file">3K-JSON-Browserexport</label><input id="v27-file" type="file" accept=".json,application/json" class="wide">
   <button id="v27-preview" type="button" class="wide">Highlights prüfen und Vorschau anzeigen</button>
   <p id="v27-status" role="status" aria-live="polite">Noch keine Datei ausgewählt.</p>
   <div id="v27-results" style="overflow-x:auto"></div>
   <button id="v27-download" type="button" hidden>Prüfbericht herunterladen</button>`;
   // Place directly after the Admin card, without changing other sections.
   const adminCard = [...target.children].find(el =>
     /^(Admin|Administrator|Admin-Bereich)$/i.test((el.querySelector('h2,h3')?.textContent || '').trim())
   );
   if (adminCard) adminCard.insertAdjacentElement('afterend', panel);
   else target.prepend(panel); // safe fallback: top of Verwaltung
   let report=null;
   const status=t=>{$('v27-status').textContent=t;};
   const visible=()=>{panel.hidden=!teamKey() || ($('login') && !$('login').hidden);};
   $('v27-preview').addEventListener('click',async()=>{
     const file=$('v27-file').files?.[0], day=Number($('v27-day').value),matchId=Number($('v27-match').value),eventId=Number($('v27-event').value);
     if (!teamKey()) return status('Bitte Dartarossa oder Big Six auswählen.');
     if (!file) return status('Bitte zuerst die JSON-Datei auswählen.');
     if (file.size > 15*1024*1024) return status('Datei zu groß (maximal 15 MB).');
     if (![day,matchId,eventId].every(Number.isSafeInteger)||day<1||day>99||matchId<1||eventId<1) return status('Spieltag, Match-ID und Event-ID prüfen.');
     try {
       const raw=JSON.parse(await file.text());
       report=parse(raw,day,matchId,eventId,teamKey());
       const box=$('v27-results');box.replaceChildren();
       const table=document.createElement('table');
       const head=document.createElement('tr');
       ['Spieltag','Spieler / Paarung','Typ','Wert','Anzahl','Hinweis'].forEach(t=>{const th=document.createElement('th');th.textContent=t;head.append(th);});table.append(head);
       for(const r of report.rows){const tr=document.createElement('tr');[r.day,r.players.join(' + '),r.label,r.value,r.count,r.needsReview?'Doppelzuordnung prüfen':''].forEach(v=>{const td=document.createElement('td');td.textContent=String(v);tr.append(td);});table.append(tr);}
       box.append(table);$('v27-download').hidden=false;
       status(`${report.rows.length} Einträge für ${selectedTeam()} / Spieltag ${day}; ${report.excluded.length} andere Mannschaft; ${report.warnings.length} Hinweise. Keine Daten gespeichert.`);
     } catch(e){report=null;$('v27-results').replaceChildren();$('v27-download').hidden=true;status('Prüfung fehlgeschlagen: '+e.message);}
   });
   $('v27-download').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='V27_Highlights_Pruefbericht.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
   $('teamSelect')?.addEventListener('change',visible);
   if($('login'))new MutationObserver(visible).observe($('login'),{attributes:true,attributeFilter:['hidden']});
   visible();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
