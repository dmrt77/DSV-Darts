const fs = require('fs');
const path = require('path');

const EVENT_ID = 6637;
const MATCH_ID = 833805;
const URL = `https://backend6.3k-darts.com/2k-backend6/api/v1/frontend/event/${EVENT_ID}/match/${MATCH_ID}/report`;
const OUT = path.join('data', `debug-match-${MATCH_ID}.json`);

async function main() {
  console.log(`Debug: lade Matchreport ${MATCH_ID} ...`);
  const response = await fetch(URL, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Dartarossa-V23-Debug'
    }
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`3K HTTP ${response.status} ${response.statusText}\n${body.slice(0,1000)}`);
  }
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); }
  catch { throw new Error(`Antwort ist kein JSON. Anfang: ${text.slice(0,500)}`); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Debug-Datei geschrieben: ${OUT}`);
  console.log(`Root-Typ: ${Array.isArray(data) ? 'Array' : typeof data}`);
  if (data && typeof data === 'object' && !Array.isArray(data)) console.log('Root-Felder:', Object.keys(data).join(', '));
}
main().catch(err => { console.error(err); process.exit(1); });
