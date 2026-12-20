/* GTab's portable data. No recordings, audio files, open timer or browser permissions. */
(function(root){
'use strict';
const stamp=n=>Number.isSafeInteger(n)&&n>0?n:0;
const compare=(a,b)=>a<b?-1:a>b?1:0;
const string=JSON.stringify;
const equal=(a,b)=>string(a)===string(b);
function schedule(value){
  if(!Number.isInteger(value?.index)||value.index<0||value.index>23)throw Error('Invalid practice week.');
  const anchor=value.anchor??null;
  if(anchor!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(anchor)||
     new Date(anchor+'T12:00:00Z').toISOString().slice(0,10)!==anchor))throw Error('Invalid practice date.');
  return {index:value.index,anchor,datesAt:stamp(value.datesAt)};
}
function merge(...copies){
  const rows=new Map(),deleted=new Map();
  let week={index:0,anchor:null,datesAt:0};
  for(const copy of copies){
    if(copy?.version!==1||!Array.isArray(copy.sessions)||!Array.isArray(copy.removed)||
       copy.sessions.length>20000||copy.removed.length>40000)throw Error('Unsupported sync data.');
    const other=schedule(copy.week);
    // Only explicit date edits have a timestamp. Opening a stale device is never an edit.
    const index=Math.max(week.index,other.index);
    if(other.datesAt>week.datesAt || (other.datesAt===week.datesAt && (other.anchor||'')>(week.anchor||'')))week=other;
    week.index=index;
    for(const [id,at] of copy.removed){
      if(typeof id!=='string'||id.length>110||!stamp(at))throw Error('Invalid removal.');
      deleted.set(id,Math.max(deleted.get(id)||0,at));
    }
    for(const raw of copy.sessions){
      const s=root.SessionData.validateSession(raw),old=rows.get(s.id);
      if(!old){rows.set(s.id,s);continue;}
      // Scores are immutable. A reflection edit and a badge may happen on different devices.
      const best=(+s.completed- +old.completed || s.seconds-old.seconds || compare(string(s),string(old)))>0?s:old;
      const note=(s.reflectionAt-old.reflectionAt||compare(s.reflection,old.reflection))>0?s:old;
      rows.set(s.id,{...best,bridgePassed:old.bridgePassed||s.bridgePassed,
        reflection:note.reflection,reflectionAt:note.reflectionAt,restoredAt:Math.max(old.restoredAt,s.restoredAt)});
    }
  }
  for(const [id,at] of deleted){
    if(rows.get(id)?.restoredAt>at)deleted.delete(id);
    else rows.delete(id);
  }
  const sessions=[...rows.values()].sort((a,b)=>a.at-b.at||compare(a.id,b.id));
  if(deleted.size&&root.WeeklyModel)week.index=Math.min(week.index,root.WeeklyModel.unlocked(sessions));
  return {version:1,week,sessions,removed:[...deleted].sort(([a],[b])=>compare(a,b))};
}
const bytes=s=>new TextEncoder().encode(s);
const base64=buf=>{
  const data=new Uint8Array(buf);let str='';
  for(let n=0;n<data.length;n+=8192)str+=String.fromCharCode(...data.subarray(n,n+8192));
  return btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
};
async function hash(s){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s))),n=>n.toString(16).padStart(2,'0')).join('');
}
async function keys(secret,kind='practice'){
  const context='GTab/'+kind+'/v1/';
  const token=await hash('GTab/access/v1/'+secret);
  const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bytes(context+secret)),'AES-GCM',false,['encrypt','decrypt']);
  const params=iv=>({name:'AES-GCM',iv,additionalData:bytes(context)});
  return {token,
    async seal(value){
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const body=await crypto.subtle.encrypt(params(iv),key,bytes(string(value)));
      const out=new Uint8Array(12+body.byteLength);out.set(iv);out.set(new Uint8Array(body),12);
      return base64(out);
    },
    async open(box){
      const data=Uint8Array.from(atob(box.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
      const buf=await crypto.subtle.decrypt(params(data.subarray(0,12)),key,data.subarray(12));
      return JSON.parse(new TextDecoder().decode(buf));
    }};
}
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>alphabet[n&31]).join('');}
function cleanCode(text){
  const code=text.toUpperCase().replace(/[\s-]/g,'');
  return code.length===16&&[...code].every(c=>alphabet.includes(c))?code:null;
}
async function pair(secret,call){
  const code=newCode(),wrap=await keys(code,'pair');
  const {until}=await call({op:'pair',token:(await keys(secret)).token,box:await wrap.seal(secret),claim:await hash(wrap.token)});
  return {code,until};
}
async function join(input,call){
  const code=cleanCode(input);
  if(!code)throw Error('code');
  const wrap=await keys(code,'pair'),res=await call({op:'join',token:wrap.token});
  const secret=await wrap.open(res.box);
  if(!/^[a-zA-Z0-9_-]{43}$/.test(secret))throw Error('code');
  return secret;
}
// Compare and swap using the server's revision. Re-read local data after every round trip.
function client(key,call){
  let rev=null,remote=null;
  const send=args=>call({...args,token:key.token});
  return async function exchange(read,apply){
    for(let n=0;n<5;n++){
      const res=await send({op:'read',rev});
      if(!res.unchanged){
        if(res.rev===null && remote!==null)throw Error('Missing cloud copy');
        remote=res.rev===null?null:merge(await key.open(res.box));
        rev=res.rev;
      }
      if(!remote&&res.unchanged)throw Error('Missing revision');
      const local=merge(read()),next=remote?merge(remote,local):local;
      // Dashboard edits must never mutate the saved revision used for comparison.
      if(!equal(local,next)&&!apply(merge(next)))return false;
      if(!equal(next,remote)){
        const box=await key.seal(next);
        try{
          const saved=await send({op:'save',rev,box});
          if(!saved.rev)throw Error('Missing revision');
          rev=saved.rev;remote=next;
        }catch(e){if(e.status===409)continue;throw e;}
      }
      if(equal(merge(read()),remote))return true;
    }
    throw Error('Sync busy');
  };
}
root.GTabSyncModel={merge,equal,keys,pair,join,cleanCode,client};
})(typeof window==='undefined'?globalThis:window);
