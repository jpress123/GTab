/* Sync only when paired. A local save never waits on network availability. */
(function(){
'use strict';
const model=window.GTabSyncModel;
const endpoint='https://gtab-jp-practice-sync.jpress1.chatgpt.site/v1';
const desktop=document.documentElement.hasAttribute('data-local-app');
const keyName='gtab-device-v1',paused='gtab-sync-paused';
const invite=new URLSearchParams(location.hash.slice(1)).get('pair');
if(invite)history.replaceState(null,'',location.pathname+location.search);
const panel=document.createElement('details');
panel.className='history-tools device-sync';
panel.innerHTML=`<summary>Device sync <span data-state role="status"></span></summary>
 <div class="sync-body">
  <p data-info>Sync progress and practice dates. Recordings and Library files stay on this device.</p>
  <form data-join hidden><label for="pair-input">Code from your Mac</label>
    <div class="sync-row"><input id="pair-input" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="XXXX XXXX XXXX XXXX" required><button class="primary">Connect</button></div>
  </form>
  <div data-tools class="sync-row" hidden><button type="button" data-pair class="primary">Pair iPad</button><button type="button" data-sync>Sync now</button><button type="button" data-off></button></div>
  <button type="button" data-resume hidden>Resume sync</button>
  <div data-ticket hidden><img alt="Scan with your iPad camera to open GTab" width="184" height="184" hidden>
    <div><strong data-code></strong><p>Scan with your iPad, or enter this code in Dashboard › Device sync. Use it once within 10 minutes.</p>
    <button type="button" data-copy>Copy code</button> <button type="button" data-cancel>Cancel code</button></div>
  </div>
  <output data-error role="status"></output>
 </div>`;
const $=q=>panel.querySelector(q);
const status=text=>$('[data-state]').textContent=text;
const error=text=>$('[data-error]').textContent=text;
let exchange=null,secret=null,running=false,again=false,timer=null,inviteTimer,qrUrl,epoch=0,code='';
let inviteTimerEnd=0,localChange=false;
const displayTime=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
function mount(host){
  const first=host.querySelector('.history-tools');
  if(first!==panel)host.insertBefore(panel,first);
}
function controls(){
  const linked=!!exchange;
  $('[data-tools]').hidden=!linked;
  $('[data-pair]').hidden=!desktop;
  $('[data-off]').textContent=desktop?'Pause sync':'Unlink device';
  $('[data-resume]').hidden=linked||!desktop;
  $('[data-join]').hidden=linked||desktop;
}
function closeTicket(){
  clearTimeout(inviteTimer);code='';
  if(qrUrl)URL.revokeObjectURL(qrUrl);
  qrUrl=null;$('img').hidden=true;$('img').removeAttribute('src');
  $('[data-ticket]').hidden=true;$('[data-code]').textContent='';
  $('[data-copy]').textContent='Copy code';
}
async function post(url,payload,headers={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),16000);
  try{
    const res=await fetch(url,{method:'POST',body:payload,headers,cache:'no-store',credentials:'omit',
      referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
    if(!res.ok)throw Object.assign(Error('Request failed'),{status:res.status});
    return url==='/api/pair-qr'?await res.blob():await res.json();
  }finally{clearTimeout(timeout);}
}
const remote=data=>post(endpoint,JSON.stringify(data),{'Content-Type':'text/plain;charset=UTF-8'});
const local=(path,body='')=>post('/api/'+path,body,{'X-GTab-Request':'1'});
function busy(){
  return window.DailyPractice?.active||window.AmbientLesson?.busy?.()||
    document.querySelector('.date-dialog[open], [data-take-start]:disabled')||
    document.querySelector('[data-hear]')?.textContent==='Stop';
}
function later(ms){
  clearTimeout(timer);
  if(exchange)timer=setTimeout(sync,ms);
}
function changed(){
  if(!exchange)return;
  status(navigator.onLine?'Pending':'Saved offline');
  later(250);
}
async function sync(){
  if(!exchange)return;
  if(running){again=true;return;}
  if(localChange&&!busy()){
    try{
      const current=PracticeHistory.syncState();
      const disk={version:1,week:JSON.parse(localStorage.getItem('gtab-weekly-path'))||current.week,
        sessions:JSON.parse(localStorage.getItem('gtab-practice-history')||'[]'),
        removed:JSON.parse(localStorage.getItem('gtab-sync-removals')||'[]')};
      const next=model.merge(current,disk);
      if(!model.equal(current,next))PracticeHistory.acceptSync(next);
      localChange=false;
    }catch{status('Check local storage');later(30000);return;}
  }
  if(navigator.onLine===false){status('Saved offline');later(30000);return;}
  const id=epoch;
  running=true;again=false;
  try{
    const ok=await exchange(()=>PracticeHistory.syncState(),next=>{
      if(id!==epoch||busy())return false;
      PracticeHistory.acceptSync(next);
      return true;
    });
    if(id!==epoch)return;
    status(ok?'Synced · '+displayTime():'After practice');
    if(code&&Date.now()>inviteTimerEnd)closeTicket();
    later(ok?30000:5000);
  }catch(e){
    if(id!==epoch)return;
    status(e.status===403?'Check pairing':e.message==='storage'||e.status===413?'Backup needed':'Saved here · retrying');
    later(30000);
  }finally{
    running=false;
    if(again)later(100);
  }
}
async function connect(value){
  const id=++epoch;
  if(!/^[A-Za-z0-9_-]{43}$/.test(value))throw Error('Invalid key');
  const key=await model.keys(value);
  if(id!==epoch)return;
  secret=value;
  exchange=model.client(key,data=>{
    if(id!==epoch)throw Error('Stopped');
    return remote(data);
  });
  controls();status('Connecting…');error('');sync();
}
async function start(){
  try{
    if(desktop){
      if(localStorage.getItem(paused)){controls();status('Paused');return;}
      await connect((await local('sync-key')).key);
    }else{
      const saved=localStorage.getItem(keyName);
      if(saved)await connect(saved);
      else{controls();status('Connect');}
    }
  }catch{controls();status('Unavailable');error('Check device storage and reopen GTab.');}
}
$('[data-sync]').onclick=()=>{status('Syncing…');sync();};
$('[data-resume]').onclick=()=>{localStorage.removeItem(paused);start();};
$('[data-off]').onclick=()=>{
  if(!desktop&&!confirm('Unlink this browser? Your practice history stays here.'))return;
  if(code&&secret)model.keys(secret).then(key=>remote({op:'cancel',token:key.token})).catch(()=>{});
  if(desktop)localStorage.setItem(paused,'1');else localStorage.removeItem(keyName);
  epoch++;secret=null;exchange=null;clearTimeout(timer);closeTicket();controls();
  status(desktop?'Paused':'Connect');error('');
};
$('[data-pair]').onclick=async()=>{
  const id=epoch;
  closeTicket();error('');$('[data-pair]').disabled=true;
  try{
    const result=await model.pair(secret,remote);
    if(id!==epoch)return;
    code=result.code;inviteTimerEnd=result.until;
    $('[data-code]').textContent=code.match(/.{4}/g).join(' ');
    $('[data-ticket]').hidden=false;
    inviteTimer=setTimeout(closeTicket,Math.max(0,result.until-Date.now()));
    $('[data-ticket]').scrollIntoView({block:'nearest'});
    const qr=await local('pair-qr',code).catch(()=>null);
    if(qr&&code===result.code){
      qrUrl=URL.createObjectURL(qr);$('img').src=qrUrl;$('img').hidden=false;
      $('[data-ticket]').scrollIntoView({block:'nearest'});
    }
  }catch{error('Connect to the internet and try again.');}
  finally{$('[data-pair]').disabled=false;}
};
$('[data-cancel]').onclick=async()=>{
  closeTicket();
  try{await remote({op:'cancel',token:(await model.keys(secret)).token});}
  catch{error('Could not cancel online. The code expires in 10 minutes.');}
};
$('[data-copy]').onclick=async()=>{
  try{await navigator.clipboard.writeText(code);$('[data-copy]').textContent='Copied';}
  catch{error('Enter the code shown above on your iPad.');}
};
$('[data-join]').onsubmit=async event=>{
  event.preventDefault();error('');
  const button=$('form button');button.disabled=true;
  try{
    const value=await model.join($('#pair-input').value,remote);
    localStorage.setItem(keyName,value);$('#pair-input').value='';
    await connect(value);
  }catch(e){
    error(e.status===403||e.message==='code'?'Check the code or get a new one on your Mac.':
      e.name==='QuotaExceededError'?'Free up browser storage and get a new code.':'Check your connection and try again.');
  }finally{button.disabled=false;}
};
window.DeviceSync={changed,mount,get paired(){return !!exchange;}};
document.addEventListener('DOMContentLoaded',async()=>{
  await start();
  if(invite&&!desktop){
    document.getElementById('nav-import').click();
    panel.open=true;
    if(!exchange)$('#pair-input').value=model.cleanCode(invite)||'';
    panel.scrollIntoView({block:'center'});
  }
});
window.addEventListener('online',()=>later(0));
window.addEventListener('offline',()=>{if(exchange)status('Saved offline');});
window.addEventListener('pageshow',()=>later(0));
window.addEventListener('focus',()=>later(200));
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)later(0);
  else if(exchange)sync();
});
window.addEventListener('storage',event=>{
  if(event.key===keyName||event.key===paused){
    epoch++;exchange=null;secret=null;closeTicket();start();
  }else if(['gtab-practice-history','gtab-weekly-path','gtab-sync-removals'].includes(event.key)){
    localChange=true;later(250);
  }
});
})();
