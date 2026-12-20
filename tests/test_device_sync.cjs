const {test}=require('node:test'),assert=require('node:assert/strict');
globalThis.crypto ||= require('node:crypto').webcrypto;
require('../session-data.js');
require('../weekly-path.js');
require('../sync-model.js');
const M=GTabSyncModel;
const seed='a'.repeat(43);
const row=(id,at=100)=>({id,at,seconds:1800,completed:true,sessionKind:'morning',weekMission:0,curriculum:'bridges-v2',exercise:'Am into F',score:92});
const snapshot=(sessions=[],anchor=null,datesAt=0,index=0)=>({version:1,week:{index,anchor,datesAt},sessions,removed:[]});
function store(){
 let rev=null,box=null,writes=0,collision=0;
 const call=async req=>{
   if(req.op==='read')return rev&&req.rev===rev?{rev,unchanged:true}:{rev,box};
   if(req.rev!==rev){collision++;throw Object.assign(Error(),{status:409});}
   writes++;box=req.box;rev=String(writes);return {rev};
 };
 return {call,get stats(){return {writes,collision};},get box(){return box;}};
}
async function device(server,init){
 const run=M.client(await M.keys(seed),server.call);
 const dev={data:init, sync(apply=true){return run(()=>dev.data,data=>{if(apply)dev.data=data;return apply;});}};
 return dev;
}
test('two offline devices converge on a single session list and the last explicit calendar edit',async()=>{
 const db=store(),a=await device(db,snapshot([row('mac')],'2026-12-23',200)),b=await device(db,snapshot([row('ipad',50)],'2026-12-22',120));
 await Promise.all([a.sync(),b.sync()]);
 await a.sync();await b.sync();
 assert.deepEqual(M.merge(a.data),M.merge(b.data));
 assert.deepEqual(a.data.sessions.map(s=>s.id),['ipad','mac']);
 assert.equal(a.data.week.anchor,'2026-12-23');
 assert.equal(db.stats.collision,1);
 assert.equal(db.stats.writes,2);
 assert.ok(!db.box.includes('Am into F'));
 b.data.week={index:0,anchor:null,datesAt:250};
 await b.sync();await a.sync();
 assert.equal(a.data.week.anchor,null);
});
test('a passive dashboard refresh never overwrites a date selection or repeats a write',async()=>{
 const db=store(),mac=await device(db,snapshot([],'2027-01-01',1));
 await mac.sync();
 const tablet=await device(db,snapshot());
 await tablet.sync();await tablet.sync();await mac.sync();
 assert.equal(tablet.data.week.anchor,'2027-01-01');
 assert.equal(db.stats.writes,1);
});
test('edits made during upload are included without touching a playing device',async()=>{
 const db=store();let changed=false;
 const a=await device({call:async req=>{
   if(req.op==='save'&&!changed){changed=true;a.data.sessions.push(row('during'));}
   return db.call(req);
 }},snapshot([row('first')]));
 assert.equal(await a.sync(),true);
 const b=await device(db,snapshot());
 assert.equal(await b.sync(false),false);assert.equal(b.data.sessions.length,0);
 assert.equal(await b.sync(true),true);assert.equal(b.data.sessions.length,2);
});
test('bad ciphertext and network failures retain every local session',async()=>{
 const s=snapshot([row('first')]);
 for(const call of [async()=>{throw Error('offline');},async()=>({rev:'a',box:'bad'})]){
   const d=await device({call},s);
   await assert.rejects(d.sync());assert.deepEqual(d.data,s);
 }
});
test('badges, reflections, clear and undo converge without losing other offline sessions',()=>{
 const a=snapshot([{...row('a'),bridgePassed:true,reflection:'old',reflectionAt:10}]);
 const b=snapshot([{...row('a'),reflection:'new',reflectionAt:20},row('b')]);
 const next=M.merge(a,b);assert.deepEqual(next,M.merge(b,a));
 assert.equal(next.sessions[0].reflection,'new');assert.ok(next.sessions[0].bridgePassed);
 const clear={...snapshot(),removed:[['a',30]]};
 assert.deepEqual(M.merge(clear,next).sessions.map(s=>s.id),['b']);
 const undo=snapshot([{...row('a'),restoredAt:40}]);
 assert.equal(M.merge(M.merge(clear,next),undo,clear).sessions.length,2);
});
test('session IDs prevent duplicate XP and bridge badges after offline practice',()=>{
 const a=snapshot([row('a'),row('b')],'2027-03-01',50);
 const b=snapshot([row('b'),{...row('c'),sessionKind:'evening',bridgePassed:true}],null,0,1);
 const next=M.merge(a,b,a,b);
 assert.equal(next.week.index,1);assert.equal(WeeklyModel.xp(next.sessions),500);assert.equal(WeeklyModel.unlocked(next.sessions),1);
 assert.equal(next.week.anchor,'2027-03-01');
});
test('sync drops extra data, rejects invalid versions and impossible dates',()=>{
 const clean=M.merge({...snapshot([{...row('a'),recording:'private'}]),files:['private'],timer:'private'});
 assert.ok(!JSON.stringify(clean).includes('private'));
 assert.throws(()=>M.merge({...snapshot(),version:3}));
 assert.throws(()=>M.merge(snapshot([],'2027-02-30')));
 assert.throws(()=>M.merge(snapshot([{...row('test'),score:-1}])));
});
test('pairing sends neither the code nor device key and rejects altered data',async()=>{
 let ticket;
 const invite=await M.pair(seed,async req=>{ticket=req;return {until:1000};});
 assert.ok(!JSON.stringify(ticket).includes(seed));assert.ok(!JSON.stringify(ticket).includes(invite.code));
 assert.equal(await M.join(invite.code.toLowerCase().match(/.{4}/g).join(' '),async()=>ticket),seed);
 await assert.rejects(M.join('invalid',async()=>ticket));
 const key=await M.keys(seed);
 const box=await key.seal(snapshot());
 await assert.rejects(key.open((box[0]==='a'?'b':'a')+box.slice(1)));
 assert.notEqual(box,await key.seal(snapshot()));
});
