'use strict';
// V24 read-only trial: no production JSON, Firestore, or V23 files modified.
const fs=require('node:fs'),path=require('node:path');
const BASE='https://backend6.3k-darts.com/2k-backend6/api/v1/frontend';
const TEAMS=[{key:'dartarossa',event:6637,phase:10217,teamId:2341,roundIds:Array.from({length:18},(_,i)=>95709+i)},
{key:'big-six',event:6639,phase:10219,teamPattern:/big\s*six/i,roundRange:[94240,94320]}];
const OUT='data/v24-test-highlights';
async function get(route){try{const r=await fetch(BASE+route,{headers:{accept:'application/json'}});if(!r.ok)return null;return await r.json()}catch{return null}}
const unique=a=>[...new Set(a)];
async function findHighlights(event,match){
 const routes=[`/event/${event}/match/${match}?matchReport=1`,`/event/${event}/match/${match}/report?matchReport=1`,`/event/${event}/match/${match}/performances?matchReport=1`];
 for(const route of routes){const data=await get(route);if(Array.isArray(data)&&data.some(x=>x.performanceTypeCd))return{route,items:data};
 if(Array.isArray(data?.performances))return{route,items:data.performances};}
 return{route:null,items:[]};
}
function normalize(rows,team,day,matchId){const output=[];
 for(const x of rows){const name=x.team?.name||'';if(team.teamId?x.team?.id!==team.teamId:!team.teamPattern.test(name))continue;
 const kind=x.performanceTypeCd,value=Number(x.value),count=Number(x.count);
 if(!['HS','HF','SG'].includes(kind)||!Number.isInteger(count)||count<1||!Number.isFinite(value))continue;
 if(kind==='HS'&&value!==180)continue;
 const members=(x.performancePlayers||[]).map(p=>p.player).filter(Boolean);
 // No guessing when multiple/zero credited players.
 const credited=members.length===1?members[0]:null;
 output.push({performanceId:x.id,matchId,day,teamId:x.team?.id,kind,value,count,participant:x.participant?.displayName||'',playerId:credited?.id||null,playerName:credited?.displayName||null,assignment:credited?'confirmed':'needs-review',isDoubles:(x.participant?.displayName||'').includes('&')});
 }
 return output;
}
async function run(team){const rounds=team.roundIds||Array.from({length:team.roundRange[1]-team.roundRange[0]+1},(_,i)=>team.roundRange[0]+i);const entries=[],requests=[];
 for(const [index,id]of rounds.entries()){
  const round=await get(`/event/${team.event}/phase/${team.phase}/round/${id}`);
  if(!Array.isArray(round?.matches))continue;
  const day=team.roundIds?index+1:Number((round.matches[0]?.round?.name||'').match(/\d+/)?.[0])||null;
  for(const match of round.matches){const h=match.participantHome?.displayName||'',a=match.participantGuest?.displayName||'';
   if(!(team.teamId?/dartarossa/i.test(h+' '+a):team.teamPattern.test(h+' '+a)))continue;
   const result=await findHighlights(team.event,match.id);requests.push({day,matchId:match.id,route:result.route,rows:result.items.length});
   entries.push(...normalize(result.items,team,day,match.id));
  }
 }
 const seen=new Set,uniqueEntries=entries.filter(e=>{const key=e.performanceId??`${e.matchId}:${e.playerId}:${e.kind}:${e.value}:${e.day}`;if(seen.has(key))return false;seen.add(key);return true});
 const summary={team:team.key,event:team.event,matchedReports:requests.filter(r=>r.route).length,performanceRows:uniqueEntries.length,unassigned:uniqueEntries.filter(x=>x.assignment!=='confirmed').length};
 fs.writeFileSync(path.join(OUT,`${team.key}.json`),JSON.stringify({summary,requests,entries:uniqueEntries},null,2)+'\n');console.log(summary);
}
(async()=>{fs.mkdirSync(OUT,{recursive:true});for(const team of TEAMS)await run(team);console.log('Test results in',OUT)})().catch(e=>{console.error(e);process.exitCode=1});
