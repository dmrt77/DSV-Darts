const fs=require('fs'),path=require('path');
const BASES=['https://backend6.3k-darts.com/2k-backend6/api/v1/frontend','https://backend-events.3k-darts.com/2k-events/api/v1'];
const paths=[
'/event/6637/statistics','/event/6637/statistics/statistics','/event/6637/player-statistics','/event/6637/participant-statistics','/event/6637/performance-statistics','/event/6637/statistic','/event/6637/stats',
'/event/6637/statistics?phaseId=10217','/event/6637/player-statistics?phaseId=10217','/event/6637/participant-statistics?phaseId=10217','/event/6637/performance-statistics?phaseId=10217',
'/event/6637/phase/10217/statistics','/event/6637/phase/10217/player-statistics','/event/6637/phase/10217/participant-statistics','/event/6637/phase/10217/performance-statistics',
'/statistics/event/6637','/statistics/event/6637?phaseId=10217','/statistics?eventId=6637','/statistics?eventId=6637&phaseId=10217'
];
const outDir='data/debug-event-6637-statistics';
const safe=s=>s.replace(/^https?:\/\//,'').replace(/[^a-z0-9]+/gi,'_').replace(/^_|_$/g,'').slice(0,180);
async function main(){fs.mkdirSync(outDir,{recursive:true});let index=[];for(const base of BASES)for(const p of paths){const url=base+p;let row={url};try{const r=await fetch(url,{headers:{Accept:'application/json','User-Agent':'Dartarossa-V23-Statistics-Debug'}});row.status=r.status;row.contentType=r.headers.get('content-type');const text=await r.text();row.bytes=text.length;row.preview=text.slice(0,300);if(r.ok){const fn=safe(url)+'.json';let body=text;try{body=JSON.stringify(JSON.parse(text),null,2)+'\n';row.json=true}catch{row.json=false}fs.writeFileSync(path.join(outDir,fn),body);row.file=fn;console.log('OK',r.status,url,'->',fn)}else console.log('NO',r.status,url)}catch(e){row.error=String(e);console.log('ERR',url,String(e))}index.push(row)}fs.writeFileSync(path.join(outDir,'index.json'),JSON.stringify(index,null,2)+'\n');if(!index.some(x=>x.status>=200&&x.status<300))throw new Error('Kein getesteter Statistics-Endpunkt war erfolgreich. index.json enthaelt alle Statuscodes und Vorschauen.');}
main().catch(e=>{console.error(e);process.exit(1)});
