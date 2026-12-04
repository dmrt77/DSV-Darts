'use strict';
// Read-only V24 diagnostic. Does not touch the production sync or Firebase.
const fs=require('node:fs'),path=require('node:path');
const BASE='https://backend6.3k-darts.com/2k-backend6/api/v1/frontend';
const OUT='data/v24-debug-highlights';
const TEAMS=[
 {key:'dartarossa',event:6637,teamId:2341,matchIds:[833830]},
 {key:'big-six',event:6639,teamPattern:/big\s*six/i,matchIds:[812148,812153]}
];
async function request(route){const url=BASE+route;try{const response=await fetch(url,{headers:{accept:'application/json'}});const text=await response.text();let json=null;try{json=JSON.parse(text)}catch{}return{route,status:response.status,bytes:text.length,json,preview:json===null?text.slice(0,250):undefined}}catch(e){return{route,error:String(e)}}}
function candidates(event,id){return [
 `/event/${event}/match/${id}?matchReport=1`,
 `/event/${event}/match/${id}/report?matchReport=1`,
 `/event/${event}/match/${id}/performances?matchReport=1`,
 `/event/${event}/match/${id}/performance?matchReport=1`,
 `/event/${event}/match/${id}/best-performances?matchReport=1`,
 `/event/${event}/match/${id}/bestPerformances?matchReport=1`,
 `/event/${event}/match/${id}/report`,
 `/event/${event}/match/${id}/performances`
]}
function extract(data){if(Array.isArray(data))return data;if(Array.isArray(data?.performances))return data.performances;if(Array.isArray(data?.bestPerformances))return data.bestPerformances;if(Array.isArray(data?.bestPerformancesList))return data.bestPerformancesList;return null}
function normalize(rows,team,matchId){const out=[];for(const x of rows){if(team.teamId?Number(x.team?.id)!==team.teamId:!team.teamPattern.test(x.team?.name||''))continue;const kind=x.performanceTypeCd,value=Number(x.value),count=Number(x.count);if(!['HS','HF','SG'].includes(kind)||!Number.isFinite(value)||!Number.isInteger(count)||count<1)continue;if(kind==='HS'&&value!==180)continue;const players=(x.performancePlayers||[]).map(p=>p.player).filter(Boolean);const p=players.length===1?players[0]:null;out.push({id:x.id,matchId,kind,value,count,playerId:p?.id??null,playerName:p?.displayName??null,participant:x.participant?.displayName??null,teamId:x.team?.id??null,isDoubles:(x.participant?.displayName||'').includes('&'),assignment:p?'confirmed':'review'});}return out}
(async()=>{fs.mkdirSync(OUT,{recursive:true});for(const team of TEAMS){const log=[],entries=[],seen=new Set;for(const id of team.matchIds){for(const route of candidates(team.event,id)){const r=await request(route);const rows=extract(r.json);const row={route:r.route,status:r.status??null,error:r.error??null,bytes:r.bytes??null,performanceRows:rows?.filter(x=>x?.performanceTypeCd).length??0,rootKeys:r.json&&!Array.isArray(r.json)?Object.keys(r.json):null,preview:r.preview};if(r.status===200&&r.json!==null){const file=`${team.key}-${id}-${String(log.length+1).padStart(2,'0')}.json`;fs.writeFileSync(path.join(OUT,file),JSON.stringify(r.json,null,2)+'\n');row.file=file;}log.push(row);if(rows){for(const e of normalize(rows,team,id)){const key=e.id??`${id}:${e.playerId}:${e.kind}:${e.value}`;if(!seen.has(key)){seen.add(key);entries.push(e)}}}console.log(team.key,r.status||'ERROR',route,row.performanceRows);}}
const summary={team:team.key,event:team.event,matches:team.matchIds,found:entries.length,needsReview:entries.filter(x=>x.assignment==='review').length,requests:log,entries};fs.writeFileSync(path.join(OUT,`${team.key}-summary.json`),JSON.stringify(summary,null,2)+'\n');}
console.log('Debug-Ausgabe:',OUT);
})().catch(e=>{console.error(e);process.exitCode=1});
