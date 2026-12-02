const fs=require('fs');
const BASE='https://backend6.3k-darts.com/2k-backend6/api/v1/frontend';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const comps=[
 {key:'dartarossa',event:6637,phase:10217,team:/1\.DSV Reutlingen Dartarossa/i,file:'data/3k-sync.json',ids:Array.from({length:18},(_,i)=>95709+i)},
 {key:'bigSix',event:6639,phase:10219,team:/big\s*six/i,file:'data/3k-sync-big-six.json',scan:[94240,94320]}
];
async function j(url,soft=false){try{let r=await fetch(url,{headers:{accept:'application/json','user-agent':'Dartarossa-V23-Sync'}});if(r.ok)return r.json();if(soft)return null;throw Error(`${r.status} ${url}`)}catch(e){if(soft)return null;throw e}}
function ma(p){let d=+p?.darts||0,s=+p?.score||0;return d?s*3/d:null}
function mean(a){a=a.filter(Number.isFinite);return a.length?a.reduce((s,v)=>s+v,0)/a.length:null}
function dayOf(rd,id){let m=rd?.matches?.[0],r=m?.round||rd?.round||rd;let text=r?.name||r?.nameCd||'';let q=text.match(/(?:Spieltag|GAMEDAY_?)\s*(\d+)/i);return q?+q[1]:(Number.isFinite(+r?.index)?+r.index+1:null)}
async function rounds(c){if(c.ids)return c.ids.map((id,i)=>({id,day:i+1}));let found=[];for(let id=c.scan[0];id<=c.scan[1];id++){let rd=await j(`${BASE}/event/${c.event}/phase/${c.phase}/round/${id}`,true);if(rd?.matches?.length){let d=dayOf(rd,id);if(d)found.push({id,day:d,rd})}await pause(20)}return [...new Map(found.map(x=>[x.day,x])).values()].sort((a,b)=>a.day-b.day)}
function metric(row,d){let darts=+row?.[`dartsFirst${d}`]||0,score=+row?.[`scoreFirst${d}`]||0;return darts&&Number.isFinite(score)?{avg:score*3/darts,darts,score}:null}
function statisticsPayload(rows,c){rows=Array.isArray(rows)?rows:[];let singles=rows.filter(x=>c.team.test(x?.team?.name||'')&&!String(x?.displayName||'').includes('&'));
 let playerStats=singles.map(x=>{let o={name:x.displayName,participantId:x.participantId};for(let d of [9,12,15,18]){let m=metric(x,d);o[`d${d}`]=m?.avg??null;o[`d${d}Count`]=m?.darts??0;o[`d${d}Darts`]=m?.darts??0;o[`d${d}Score`]=m?.score??0}return o}).sort((a,b)=>a.name.localeCompare(b.name,'de'));
 let teamDarts={};for(let d of [9,12,15,18]){let darts=0,score=0;for(let x of singles){let m=metric(x,d);if(m){darts+=m.darts;score+=m.score}}teamDarts[`d${d}`]=darts?{avg:score*3/darts,darts,score,players:singles.filter(x=>metric(x,d)).length}:null}
 return {playerStats,teamDarts};
}
async function sync(c){let old={matches:[]};try{old=JSON.parse(fs.readFileSync(c.file,'utf8'))}catch{}
 let rs=await rounds(c),own=[],teamDays=new Map(),resolved=old.teamName||null;
 for(const rr of rs){let day=rr.day,id=rr.id,rd=rr.rd||await j(`${BASE}/event/${c.event}/phase/${c.phase}/round/${id}`);for(const m of rd.matches||[]){let home=m.participantHome?.displayName,away=m.participantGuest?.displayName;if(!home||!away)continue;let rep=null,ha=null,aa=null;if(m.statusCd==='FINISH'&&m.hasPerformances){rep=await j(`${BASE}/event/${c.event}/match/${m.id}/report`,true);if(rep){let g=Array.isArray(rep)?rep:(rep.matches||[]);ha=mean(g.map(x=>ma(x.participantHome)));aa=mean(g.map(x=>ma(x.participantGuest)));for(const [n,v] of [[home,ha],[away,aa]]){if(!teamDays.has(n))teamDays.set(n,[]);if(Number.isFinite(v))teamDays.get(n).push(v)}}}if(c.team.test(home)||c.team.test(away)){let oh=c.team.test(home);resolved=oh?home:away;let x={day,roundId:id,matchId:m.id,home,away,opponent:oh?away:home,status:m.statusCd,lastUpdate:m.lastUpdate||null};if(Number.isFinite(ha)&&Number.isFinite(aa)){x.homeAvg=ha;x.awayAvg=aa;x.ownAvg=oh?ha:aa;x.oppAvg=oh?aa:ha;x.diff=x.ownAvg-x.oppAvg;x.result=oh?`${m.setsHome}:${m.setsAway}`:`${m.setsAway}:${m.setsHome}`}own.push(x)}}}
 for(let d=1;d<=18;d++)if(!own.some(x=>x.day===d))own.push({day:d,status:'OFFEN'});
 let leagueTeams=[...teamDays].map(([name,v])=>({name,played:v.length,seasonAvg:mean(v)})).sort((a,b)=>b.seasonAvg-a.seasonAvg),fin=own.filter(x=>Number.isFinite(x.ownAvg));
 let statistics=await j(`${BASE}/event/${c.event}/statistics`,true),extra=statisticsPayload(statistics,c);
 let payload={schema:5,key:c.key,eventId:c.event,phaseId:c.phase,teamName:resolved||old.teamName||c.key,updatedAt:new Date().toISOString(),seasonAvg:mean(fin.map(x=>x.ownAvg)),leagueTeams,matches:own.sort((a,b)=>a.day-b.day),playerStats:extra.playerStats,teamDarts:extra.teamDarts};
 fs.writeFileSync(c.file,JSON.stringify(payload,null,2)+'\n');console.log(`${c.key}: ${rs.length} Runden, ${fin.length} Spiele, ${extra.playerStats.length} Spieler mit D9-D18`)}
(async()=>{for(const c of comps)await sync(c)})().catch(e=>{console.error(e);process.exit(1)});
