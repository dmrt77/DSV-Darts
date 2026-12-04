'use strict';
// Read-only diagnostic for 3K best performances, separate from production sync.
const fs = require('node:fs');
const path = require('node:path');
const BASE = 'https://backend6.3k-darts.com/2k-backend6/api/v1/frontend';
const EVENT = 6637, PHASE = 10217, ROUND = 95714;
const DIR = 'data/debug-bestleistungen-95714';
const routes = [
  `/event/${EVENT}/phase/${PHASE}/round/${ROUND}`,
  `/event/${EVENT}/phase/${PHASE}/round/${ROUND}/best-performances`,
  `/event/${EVENT}/phase/${PHASE}/round/${ROUND}/bestPerformances`,
  `/event/${EVENT}/phase/${PHASE}/round/${ROUND}/performances`,
  `/event/${EVENT}/phase/${PHASE}/group/${ROUND}/best-performances`,
  `/event/${EVENT}/phase/${PHASE}/group/${ROUND}/bestPerformances`,
  `/event/${EVENT}/phase/${PHASE}/group/${ROUND}/performances`,
  `/event/${EVENT}/best-performances?roundId=${ROUND}`,
  `/event/${EVENT}/performances?roundId=${ROUND}`
];
const records=[];
async function probe(route){
  const url=BASE+route;
  const row={route};
  try {
    const response=await fetch(url,{headers:{accept:'application/json','user-agent':'Dartarossa-V24-Debug'}});
    row.status=response.status;
    const text=await response.text();
    row.bytes=text.length;
    let data;
    try {data=JSON.parse(text);row.json=true;}catch {row.json=false;}
    if(response.ok && data!==undefined){
      row.keys=Array.isArray(data)?['array']:Object.keys(data||{});
      row.file=`response-${String(records.length+1).padStart(2,'0')}.json`;
      fs.writeFileSync(path.join(DIR,row.file),JSON.stringify(data,null,2)+'\n');
      if(route.endsWith(`/round/${ROUND}`)){
        const matches=Array.isArray(data?.matches)?data.matches:[];
        row.matches=matches.map(m=>({id:m.id,home:m.participantHome?.displayName,away:m.participantGuest?.displayName}));
        for(const m of matches){
          if(!/dartarossa/i.test(`${m.participantHome?.displayName||''} ${m.participantGuest?.displayName||''}`))continue;
          for(const tail of ['best-performances','bestPerformances','performances','highlights','report/best-performances','report/performances']){
            const candidate=`/event/${EVENT}/match/${m.id}/${tail}`;
            if(!routes.includes(candidate))routes.push(candidate);
          }
        }
      }
    } else row.preview=text.slice(0,180);
  }catch(err){row.error=String(err)}
  records.push(row);
  console.log(row.status||'ERROR',route,row.file||row.error||'');
}
(async()=>{
 fs.mkdirSync(DIR,{recursive:true});
 for(let i=0;i<routes.length;i++)await probe(routes[i]);
 fs.writeFileSync(path.join(DIR,'index.json'),JSON.stringify({event:EVENT,phase:PHASE,round:ROUND,results:records},null,2)+'\n');
 console.log('Diagnostic index saved:',path.join(DIR,'index.json'));
})().catch(e=>{console.error(e);process.exitCode=1});
