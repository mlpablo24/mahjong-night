{
//ENGINE-START
const NUMS='一二三四五六七八九',WCH='東南西北',WN=['East','South','West','North'];
const BOTN=['Plum bot','Orchid bot','Bamboo bot','Chrysanthemum bot'];
const CLAIM_MS=12000,ORPH=[0,8,9,17,18,26,27,28,29,30,31,32,33];
function tname(k){if(k<9)return(k+1)+' Characters';if(k<18)return(k-8)+' Dots';if(k<27)return(k-17)+' Bamboo';if(k<31)return WN[k-27]+' Wind';return['Red','Green','White'][k-31]+' Dragon'}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function counts(a){const c=new Array(34).fill(0);for(const k of a)c[k]++;return c}
function sets(c,i,po){while(i<34&&!c[i])i++;if(i===34)return true;
 if(c[i]>=3){c[i]-=3;const ok=sets(c,i,po);c[i]+=3;if(ok)return true}
 if(!po&&i<27&&i%9<7&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;const ok=sets(c,i,po);c[i]++;c[i+1]++;c[i+2]++;if(ok)return true}
 return false}
function winShape(t,nm){if(t.length+3*nm!==14)return null;const c=counts(t);
 if(nm===0){if(ORPH.every(k=>c[k]>=1)&&ORPH.reduce((a,k)=>a+c[k],0)===14)return{orphans:true};if(c.filter(x=>x===2).length===7)return{pairs:true}}
 let std=false,allP=false;
 for(let p=0;p<34;p++)if(c[p]>=2){c[p]-=2;if(!std&&sets(c,0,false))std=true;if(!allP&&sets(c,0,true))allP=true;c[p]+=2}
 return std?{std:true,allP}:null}
function seatWind(S,s){return(s-S.dealer+4)%4}
function sortH(h){return h.sort((a,b)=>a-b)}
function take(h,k,n=1){for(let i=0;i<n;i++){const j=h.indexOf(k);if(j<0)return false;h.splice(j,1)}return true}
function log(S,s,m){S.log.push({s,m});if(S.log.length>6)S.log.shift()}
function seatOf(S,u){return S.seats.findIndex(x=>x&&x.uid===u)}
function newTable(host){return{v:1,phase:'lobby',host,seats:[null,null,null,null],scores:[0,0,0,0],dealer:0,wind:0,hand:0,ack:{},seq:0,log:[],updated:Date.now()}}
function deal(S){const w=[];for(let k=0;k<34;k++)for(let i=0;i<4;i++)w.push(k);S.wall=shuffle(w);
 S.hands=[[],[],[],[]];S.melds=[[],[],[],[]];S.disc=[[],[],[],[]];S.pond=[];
 for(let r=0;r<13;r++)for(let s=0;s<4;s++)S.hands[s].push(S.wall.pop());
 S.hands.forEach(sortH);S.phase='play';S.result=null;S.lastDisc=null;S.log=[];
 log(S,-1,'Hand '+(S.hand+1)+' begins');drawT(S,S.dealer,false)}
function drawT(S,s,back){S.claim=null;if(!S.wall.length){S.phase='end';S.stage='x';S.result={type:'draw'};log(S,-1,'The wall is empty: drawn hand');return true}
 const k=back?S.wall.shift():S.wall.pop();S.hands[s].push(k);sortH(S.hands[s]);S.drawn=k;S.turn=s;S.stage='discard';return true}
function claimOpts(S,t){const{k,from}=S.lastDisc,h=S.hands[t],c=counts(h),o=[];
 if(winShape(h.concat(k),S.melds[t].length))o.push({kind:'win'});
 if(c[k]>=2)o.push({kind:'pong'});
 if(c[k]>=3&&S.wall.length)o.push({kind:'kong'});
 if(t===(from+1)%4&&k<27){const n=k%9;for(const d of[-2,-1,0]){if(n+d<0||n+d+2>8)continue;const a=k+d;if([a,a+1,a+2].filter(x=>x!==k).every(x=>c[x]>0))o.push({kind:'chow',opt:a})}}
 return o}
function turnOpts(S,s){const h=S.hands[s],c=counts(h),w=S.wall.length>0;
 return{win:S.drawn!=null&&!!winShape(h,S.melds[s].length),ankan:w?c.map((n,k)=>n>=4?k:-1).filter(k=>k>=0):[],
  kakan:w?S.melds[s].filter(m=>m.t==='pong'&&c[m.tiles[0]]).map(m=>m.tiles[0]):[]}}
/* where a thrown tile lands: a random free spot (0-85) on a grid around the compass, nudged and tilted a little.
   Each spot holds one tile, so tiles never overlap; past 86 discards they go in the gaps between spots. */
const POND_SPOTS=86;
function spot(S,k){const P=S.pond||(S.pond=[]),used=new Set(P.map(p=>p.i)),free=[];
 for(let i=0;i<POND_SPOTS;i++)if(!used.has(i))free.push(i);
 let i=free.length?free[Math.floor(Math.random()*free.length)]:POND_SPOTS;if(!free.length)while(used.has(i))i++;
 const r2=()=>Math.round((Math.random()*2-1)*100)/100;return{k,i,jx:r2(),jy:r2(),r:Math.round(Math.random()*16-8)}}
function discard(S,s,k){if(!take(S.hands[s],k))return false;S.disc[s].push(k);(S.pond||(S.pond=[])).push(spot(S,k));S.lastDisc={k,from:s};S.drawn=null;log(S,s,'discarded '+tname(k));
 const elig={};for(let i=1;i<4;i++){const t=(s+i)%4,o=claimOpts(S,t);if(o.length)elig[t]=o}
 if(Object.keys(elig).length){S.stage='claim';S.claim={elig,resp:{},until:Date.now()+CLAIM_MS}}else drawT(S,(s+1)%4,false);return true}
function claimDone(S,now){return Object.keys(S.claim.elig).every(s=>s in S.claim.resp)||now>=S.claim.until}
function resolveClaim(S){const{k,from}=S.lastDisc,r=S.claim.resp,R=s=>r[s]&&r[s].kind,order=[1,2,3].map(i=>(from+i)%4);
 for(const s of order)if(R(s)==='win'){S.disc[from].pop();S.pond&&S.pond.pop();S.hands[s].push(k);sortH(S.hands[s]);return win(S,s,false,from)}
 for(const s of order){const kd=R(s);if(kd==='pong'||kd==='kong'){const n=kd==='pong'?3:4;S.disc[from].pop();S.pond&&S.pond.pop();take(S.hands[s],k,n-1);
  S.melds[s].push({t:kd,tiles:Array(n).fill(k),from});log(S,s,kd+'ed '+tname(k));
  if(kd==='kong')return drawT(S,s,true);S.claim=null;S.turn=s;S.stage='discard';S.drawn=null;return true}}
 const s=(from+1)%4;if(R(s)==='chow'){const a=r[s].opt;S.disc[from].pop();S.pond&&S.pond.pop();for(const x of[a,a+1,a+2])if(x!==k)take(S.hands[s],x);
  S.melds[s].push({t:'chow',tiles:[a,a+1,a+2],from});log(S,s,'chowed '+tname(k));S.claim=null;S.turn=s;S.stage='discard';S.drawn=null;return true}
 return drawT(S,(from+1)%4,false)}
function score(S,s,self){const h=S.hands[s],M=S.melds[s],sh=winShape(h,M.length),L=[];
 if(sh.orphans)L.push(['Thirteen orphans',13]);else{
  L.push(['Winning hand',1]);
  if(sh.pairs)L.push(['Seven pairs',4]);
  if(self)L.push(['Self-drawn',1]);
  if(M.every(m=>m.c))L.push(['Fully concealed',1]);
  if(sh.std&&sh.allP&&M.every(m=>m.t!=='chow'))L.push(['All pungs',3]);
  const all=h.concat(...M.map(m=>m.tiles)),su=new Set(all.filter(k=>k<27).map(k=>Math.floor(k/9))),hon=all.some(k=>k>=27);
  if(!su.size)L.push(['All honours',10]);else if(su.size===1)L.push(hon?['Half flush',3]:['Full flush',7]);
  if(!sh.pairs){const c=counts(h),pk=new Set(M.filter(m=>m.t!=='chow').map(m=>m.tiles[0]));for(let k=27;k<34;k++)if(c[k]>=3)pk.add(k);
   for(const k of pk){if(k>=31)L.push([tname(k)+' pung',1]);else if(k>=27){if(k-27===seatWind(S,s))L.push(['Seat wind pung',1]);if(k-27===S.wind)L.push(['Round wind pung',1])}}}
  if(!S.wall.length)L.push(['Last tile',1])}
 return{lines:L,faan:Math.min(13,L.reduce((a,l)=>a+l[1],0))}}
function win(S,s,self,from){const sc=score(S,s,self),pay=[0,0,0,0];
 if(self){for(let i=0;i<4;i++)if(i!==s){pay[i]-=sc.faan;pay[s]+=sc.faan}}else{pay[from]-=2*sc.faan;pay[s]+=2*sc.faan}
 for(let i=0;i<4;i++)S.scores[i]+=pay[i];
 S.phase='end';S.stage='x';S.claim=null;S.result={type:'win',seat:s,self,from,lines:sc.lines,faan:sc.faan,pay,hand:S.hands[s].slice()};
 log(S,s,self?'won by self-draw':'won on a discard');return true}
function nextHand(S){const r=S.result;if(r&&r.type==='win'&&r.seat!==S.dealer){S.dealer=(S.dealer+1)%4;if(S.dealer===0)S.wind=(S.wind+1)%4}S.hand++;deal(S)}
function kong(S,s,k,added){const h=S.hands[s];if(added){const m=S.melds[s].find(m=>m.t==='pong'&&m.tiles[0]===k);if(!m||!take(h,k))return false;m.t='kong';m.tiles.push(k)}
 else{if(counts(h)[k]<4)return false;take(h,k,4);S.melds[s].push({t:'kong',tiles:[k,k,k,k],c:true})}
 log(S,s,'declared a kong of '+tname(k));return drawT(S,s,true)}
const cleanName=n=>String(n==null?'':n).replace(/[\u0000-\u001f\u007f-\u009f<>&"'`]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
function act(S,seat,a,uid){const t=a&&a.type;
 if(t==='name'){if(seat<0||!S.seats[seat]||S.seats[seat].bot)return false;const n=cleanName(a.name);if(!n||S.seats[seat].name===n)return false;S.seats[seat].name=n;return true}
 if(t==='sit'){const i=a.seat|0;if(i<0||i>3)return false;const cur=S.seats[i];if(cur&&!cur.bot)return false;
  const old=seatOf(S,uid);if(old>=0){if(S.phase!=='lobby')return false;S.seats[old]=null}S.seats[i]={uid,name:cleanName(a.name)};return true}
 if(t==='leave'&&S.phase==='lobby'&&seat>=0){S.seats[seat]=null;return true}
 if(t==='bot'&&uid===S.host&&S.phase==='lobby'){const i=a.seat|0;if(i<0||i>3||S.seats[i])return false;S.seats[i]={bot:true};return true}
 if(t==='unbot'&&uid===S.host&&S.phase==='lobby'){const i=a.seat|0;if(!(S.seats[i]&&S.seats[i].bot))return false;S.seats[i]=null;return true}
 if(t==='start'&&uid===S.host&&S.phase==='lobby'){if(!S.seats.some(x=>x&&!x.bot))return false;S.seats=S.seats.map(x=>x||{bot:true});deal(S);return true}
 if(t==='next'&&S.phase==='end'&&seat>=0){nextHand(S);return true}
 if(S.phase!=='play'||seat<0)return false;
 if(S.stage==='discard'&&seat===S.turn){const o=turnOpts(S,seat);
  if(t==='discard')return discard(S,seat,a.k);
  if(t==='tsumo'&&o.win)return win(S,seat,true,-1);
  if(t==='ankan'&&o.ankan.includes(a.k))return kong(S,seat,a.k,false);
  if(t==='kakan'&&o.kakan.includes(a.k))return kong(S,seat,a.k,true);
  return false}
 if(S.stage==='claim'&&t==='claim'){const o=S.claim.elig[seat];if(!o||seat in S.claim.resp)return false;
  if(a.kind!=='pass'&&!o.some(x=>x.kind===a.kind&&(a.kind!=='chow'||x.opt===a.opt)))return false;
  S.claim.resp[seat]={kind:a.kind,opt:a.opt};if(claimDone(S,Date.now()))resolveClaim(S);return true}
 return false}
function pickDiscard(S,s){const h=S.hands[s],c=counts(h),lucky=k=>k>=31||k-27===seatWind(S,s)||k-27===S.wind;let best=null,bv=1e9;
 for(const k of new Set(h)){let v=c[k]*4;
  if(k<27){const n=k%9;for(const d of[-2,-1,1,2])if(n+d>=0&&n+d<=8)v+=c[k+d]*(Math.abs(d)===1?2:1);if(n===0||n===8)v-=1}
  else{v-=1;if(c[k]>=2&&lucky(k))v+=3}
  v+=Math.random()*.5;if(v<bv){bv=v;best=k}}return best}
function botClaim(S,s){const o=S.claim.elig[s],has=k=>o.find(x=>x.kind===k),k=S.lastDisc.k;
 if(has('win'))return{kind:'win'};if(has('kong'))return{kind:'kong'};
 if(has('pong')&&(k>=27||Math.random()<.5))return{kind:'pong'};
 const ch=o.filter(x=>x.kind==='chow');if(ch.length&&Math.random()<.35)return ch[0];return{kind:'pass'}}
function botTurn(S,s){const o=turnOpts(S,s);if(o.win)return win(S,s,true,-1);if(o.ankan.length)return kong(S,s,o.ankan[0],false);
 if(o.kakan.length)return kong(S,s,o.kakan[0],true);return discard(S,s,pickDiscard(S,s))}
function botAct(S,now){if(S.phase!=='play')return false;
 if(S.stage==='claim'){let acted=false;for(const s of Object.keys(S.claim.elig))if(!(s in S.claim.resp)&&S.seats[s].bot){S.claim.resp[s]=botClaim(S,+s);acted=true}
  if(claimDone(S,now)){resolveClaim(S);return true}return acted}
 if(S.seats[S.turn].bot)return botTurn(S,S.turn);return false}
//ENGINE-END

/* ---------- tile faces ---------- */
const INK='#1d1b18',RED='#b3121f',GRN='#12704e',BLU='#1d4f91',GRY='#8b7f6b';
const PIN=[[8,[[15,20]]],[5.4,[[15,11],[15,29]]],[4.8,[[8,9],[15,20],[22,31]]],[4.8,[[9,12],[21,12],[9,28],[21,28]]],[4.4,[[8,10],[22,10],[15,20],[8,30],[22,30]]],[4.2,[[9,9],[21,9],[9,20],[21,20],[9,31],[21,31]]],[3.6,[[7,7],[15,10],[23,13],[9,23],[21,23],[9,33],[21,33]]],[3.6,[[9,7],[21,7],[9,15.5],[21,15.5],[9,24.5],[21,24.5],[9,33],[21,33]]],[3.6,[[7,9],[15,9],[23,9],[7,20],[15,20],[23,20],[7,31],[15,31],[23,31]]]];
const SOU=[null,[[15,12],[15,28]],[[15,12],[9,28],[21,28]],[[9,12],[21,12],[9,28],[21,28]],[[8,11],[22,11],[15,20],[8,29],[22,29]],[[7,12],[15,12],[23,12],[7,28],[15,28],[23,28]],[[15,8],[7,20],[15,20],[23,20],[7,32],[15,32],[23,32]],[[6,12],[12,12],[18,12],[24,12],[6,28],[12,28],[18,28],[24,28]],[[7,8],[15,8],[23,8],[7,20],[15,20],[23,20],[7,32],[15,32],[23,32]]];
const ix=(s,c=GRY)=>`<text class="ix" x="2.6" y="7.4" font-size="6.2" fill="${c}">${s}</text>`;
function face(k){let b='';
 if(k<9)b=`<text x="15" y="18" font-size="14" fill="${INK}">${NUMS[k]}</text><text x="15" y="35" font-size="14" fill="${RED}">萬</text>`+ix(k+1);
 else if(k<18){const n=k-9,[r,P]=PIN[n];P.forEach(([x,y],i)=>{const col=n===0?BLU:(n===4&&i===2)||(n>=6&&i<3&&n!==7)?RED:i%2?GRN:BLU;
  b+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><circle cx="${x}" cy="${y}" r="${r*.5}" fill="#fffaf0"/><circle cx="${x}" cy="${y}" r="${r*.22}" fill="${col}"/>`})}
 else if(k<27){const n=k-18;
  if(!n)b=`<rect x="12.5" y="6" width="5" height="28" rx="2.4" fill="${GRN}"/><rect x="11.5" y="13" width="7" height="1.6" fill="${RED}"/><rect x="11.5" y="25" width="7" height="1.6" fill="${RED}"/><circle cx="15" cy="20" r="2" fill="${RED}"/>`;
  else{const h=n>=6?9:12;SOU[n].forEach(([x,y],i)=>{const col=(n===4&&i===2)||(n===8&&i===4)||(n===6&&i===0)?RED:GRN;b+=`<rect x="${x-1.8}" y="${y-h/2}" width="3.6" height="${h}" rx="1.6" fill="${col}"/><rect x="${x-2.3}" y="${y-.6}" width="4.6" height="1.2" fill="${col}"/>`})}}
 else if(k<31)b=`<text x="15" y="29" font-size="20" fill="${INK}">${WCH[k-27]}</text>`+ix('ESWN'[k-27]);
 else if(k===31)b=`<text x="15" y="29" font-size="21" fill="${RED}">中</text>`;
 else if(k===32)b=`<text x="15" y="29" font-size="20" fill="${GRN}">發</text>`;
 else b=`<rect x="6.5" y="7" width="17" height="26" rx="2" fill="none" stroke="${BLU}" stroke-width="2"/><rect x="9.5" y="10" width="11" height="20" rx="1" fill="none" stroke="${BLU}" stroke-width=".8"/>`;
 return `<svg viewBox="0 0 30 40" aria-hidden="true">${b}</svg>`}
const FACE=[];for(let k=0;k<34;k++)FACE[k]=face(k);
const tile=(k,c='')=>`<span class="t ${c}" role="img" aria-label="${tname(k)}" title="${tname(k)}">${FACE[k]}</span>`;
for(const el of document.querySelectorAll('[data-tiles]'))el.innerHTML=el.dataset.tiles.split('|').map(g=>g.split(',').map(k=>tile(+k)).join('')).join('<span class="gap"></span>');
const BACK='<span class="t back"></span>';

/* ---------- state & helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let uid=null,local=false,S=null,code=null,pending=null,sel=-1,hosting=false;
let driveT=null,loadT=null,retryT=null,saveT=null,peer=null,hostConn=null,lastMsg=0;
const conns=new Set();let toks={};
const PFX='mahjong-night-v1-',CODE_RE=/^[A-HJ-NP-Z]{5}$/,MAX_CONNS=12;
const myId=()=>local?'me':uid;
const mySeat=()=>S?seatOf(S,myId()):-1;
const amHost=()=>local||hosting;
function nameOf(s){const x=S.seats[s];if(!x)return'Empty seat';if(x.bot)return BOTN[s];if(x.uid===myId())return'You';return x.name||'Friend'}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,4000)}
const rid=(n,a='abcdefghijklmnopqrstuvwxyz0123456789')=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>a[b%a.length]).join('');
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
function myTok(){let t=ls.get('mjtok');if(!/^[a-z0-9]{24}$/.test(t||'')){t=rid(24);ls.set('mjtok',t)}return t}
const inviteURL=c=>location.origin+location.pathname+'#t='+c;
function setHash(c){history.replaceState(null,'',location.pathname+(c?'#t='+c:''))}
function lobMsg(h,p){$('#board').innerHTML=`<div class="lob"><h2>${esc(h)}</h2>${p?`<p class="msg">${esc(p)}</p>`:''}</div>`}

/* ---------- home ---------- */
$('#logo').innerHTML=FACE[31];
$('#fan').innerHTML=[27,31,4,13,22,32,33].map((k,i)=>`<span class="t" style="transform:translateX(-50%) rotate(${(i-3)*11}deg)">${FACE[k]}</span>`).join('');
function renderHome(){const sv=savedHost(),r=$('#resume');if(!r)return;
 if(sv){r.hidden=false;$('#resumeCode').textContent=sv.code}else r.hidden=true}

/* ---------- connections: players link browser to browser (WebRTC via PeerJS); the host's page runs the game ---------- */
function openPeer(id,onOpen,onErr){killPeer();if(typeof Peer!=='function'){lobMsg('Online play could not load','Reload the page and try again.');return}
 const p=id?new Peer(id,{debug:0}):new Peer({debug:0});peer=p;
 p.on('open',()=>{if(peer===p)onOpen(p)});
 p.on('error',e=>{if(peer===p)onErr(e&&e.type||'error')});
 p.on('disconnected',()=>{if(peer===p&&!p.destroyed)setTimeout(()=>{try{if(peer===p&&!p.destroyed&&p.disconnected)p.reconnect()}catch(e){}},2000)});
 return p}
function killPeer(){const p=peer;peer=null;hostConn=null;conns.clear();if(p)try{p.destroy()}catch(e){}}
const netErr=t=>t==='browser-incompatible'?'This browser can’t do online play. Try a recent Chrome, Safari, Firefox or Edge.':'Can’t reach the connection service. Check your internet; retrying…';

/* host */
function savedHost(){try{const v=JSON.parse(ls.get('mjhost')||'null');if(v&&CODE_RE.test(v.code)&&v.S&&Date.now()-v.at<12*3600e3)return v}catch(e){}return null}
function saveHost(){clearTimeout(saveT);saveT=setTimeout(()=>{if(hosting&&S&&code)ls.set('mjhost',JSON.stringify({code,uid,toks,S,at:Date.now()}))},300)}
function genCode(){return rid(5,'ABCDEFGHJKLMNPQRSTUVWXYZ')}
function startHost(c,saved,tries=0){closeTable();code=c;hosting=true;local=false;
 if(saved){uid=saved.uid;toks=saved.toks||{};S=saved.S}else{uid='h-'+rid(10);toks={};S=newTable(uid);S.seats[0]={uid,name:myName()}}
 show(true);setHash(c);render();if(!saved)toast('Opening your table…');
 openPeer(PFX+c,()=>{if(code!==c)return;toast(saved?'Table '+c+' is open again.':'Table '+c+' is open. Send your friends the invite link.');commit();drive()},
  t=>{if(code!==c)return;
   if(t==='unavailable-id'){if(!saved&&tries<4)return startHost(genCode(),null,tries+1);toast('Reopening table '+c+'… (this can take a minute)');}
   else toast(netErr(t));
   clearTimeout(retryT);retryT=setTimeout(()=>{if(code===c&&hosting&&(!peer||peer.disconnected||peer.destroyed))startHost(c,{code:c,uid,toks,S})},6000)});
 peer&&peer.on('connection',onGuest)}
const ACT_TYPES=new Set(['sit','leave','name','discard','claim','tsumo','ankan','kakan','next']);
function onGuest(conn){if(!hosting||conns.size>=MAX_CONNS){try{conn.close()}catch(e){}return}
 const st={conn,uid:null,hits:[]};conns.add(st);
 conn.on('data',d=>{try{hostMsg(st,d)}catch(e){}});
 const bye=()=>conns.delete(st);conn.on('close',bye);conn.on('error',bye)}
function hostMsg(st,d){const now=Date.now();st.hits=st.hits.filter(t=>now-t<5000);st.hits.push(now);
 if(st.hits.length>40){try{st.conn.close()}catch(e){}conns.delete(st);return}
 if(!d||typeof d!=='object'||Array.isArray(d))return;let len=0;try{len=JSON.stringify(d).length}catch(e){return}if(len>2000)return;
 if(d.t==='hello'){if(typeof d.tok!=='string'||!/^[a-z0-9]{24}$/.test(d.tok))return;
  if(!toks[d.tok]){const ks=Object.keys(toks);if(ks.length>60)delete toks[ks[0]];toks[d.tok]='g-'+rid(10)}
  st.uid=toks[d.tok];const s=seatOf(S,st.uid),n=cleanName(d.name);if(s>=0&&n&&S.seats[s].name!==n){S.seats[s].name=n;commit()}else sendState(st);saveHost();return}
 if(d.t==='act'&&st.uid){const a=d.a;if(typeof d.n!=='number'||!Number.isInteger(d.n)||d.n<=(S.ack[st.uid]||0)||d.n>1e9)return;
  if(!a||typeof a!=='object'||Array.isArray(a)||!ACT_TYPES.has(a.type))return;
  S.ack[st.uid]=d.n;try{act(S,seatOf(S,st.uid),a,st.uid)}catch(e){}commit();drive()}}
function viewFor(v){const o=JSON.parse(JSON.stringify(S));
 if(o.wall)o.wall=o.wall.map(()=>-1);
 if(o.disc){const n=o.disc.reduce((a,d)=>a+d.length,0);o.disc=[Array(n).fill(-1),[],[],[]]}
 if(o.log)o.log=o.log.filter(l=>!/^discarded /.test(l.m));
 if(o.phase==='play'){if(o.hands)o.hands=o.hands.map((h,i)=>i===v?h:h.map(()=>-1));if(o.turn!==v)o.drawn=null;
  if(o.claim&&o.claim.elig){const e={};if(v>=0&&o.claim.elig[v])e[v]=o.claim.elig[v];o.claim.elig=e}}
 return o}
function sendState(st){if(!st.uid||!st.conn.open)return;try{st.conn.send({t:'state',s:JSON.stringify(viewFor(seatOf(S,st.uid))),you:st.uid})}catch(e){}}
function commit(){render();if(local||!S||!hosting)return;S.seq++;S.updated=Date.now();for(const st of conns)sendState(st);saveHost()}

/* guest */
function joinTable(c){needName(()=>{closeTable();code=c;hosting=false;local=false;show(true);setHash(c);lobMsg('Finding table '+c+'…');
 openPeer(null,()=>connectHost(c),t=>{if(code!==c)return;
  if(t==='peer-unavailable'){if(!S)lobMsg('Table '+c+' isn’t open right now','Check the code, or ask the host to open their page. This keeps trying.');else toast('Waiting for the host to come back…')}
  else toast(netErr(t));
  clearTimeout(retryT);retryT=setTimeout(()=>{if(code===c&&!hosting&&!(hostConn&&hostConn.open)){if(peer&&!peer.destroyed&&!peer.disconnected)connectHost(c);else joinTable(c)}},5000)})})}
function connectHost(c){if(!peer||code!==c)return;let conn;try{conn=peer.connect(PFX+c,{reliable:true,serialization:'json'})}catch(e){return}hostConn=conn;
 clearTimeout(loadT);loadT=setTimeout(()=>{if(code===c&&!S)lobMsg('Still looking for table '+c+'…','If this takes long, check the code with your host.')},12000);
 conn.on('open',()=>{if(hostConn===conn)conn.send({t:'hello',tok:myTok(),name:myName()})});
 conn.on('data',d=>{if(hostConn===conn&&code===c)try{guestMsg(d)}catch(e){}});
 conn.on('close',()=>{if(hostConn!==conn||code!==c)return;hostConn=null;toast('Lost the host. Reconnecting…');clearTimeout(retryT);retryT=setTimeout(()=>{if(code===c&&!hosting)connectHost(c)},3000)})}
/* everything from another browser is untrusted: strip markup characters, cap sizes, refuse odd keys */
function scrub(v,d=0){if(d>8)return null;if(typeof v==='string')return v.replace(/[\u0000-\u001f\u007f<>&"'`]/g,'').slice(0,200);
 if(typeof v==='number')return Number.isFinite(v)?v:0;if(typeof v==='boolean'||v===null)return v;
 if(Array.isArray(v))return v.slice(0,200).map(x=>scrub(x,d+1));
 if(typeof v==='object'){const o={};for(const k of Object.keys(v).slice(0,80)){if(k==='__proto__'||k==='constructor'||k==='prototype')continue;o[k]=scrub(v[k],d+1)}return o}return null}
function okState(n){return n&&Array.isArray(n.seats)&&n.seats.length===4&&Array.isArray(n.scores)&&n.scores.length===4&&typeof n.seq==='number'&&['lobby','play','end'].includes(n.phase)&&Array.isArray(n.log)&&(n.phase==='lobby'||Array.isArray(n.hands)&&n.hands.length===4&&Array.isArray(n.disc)&&Array.isArray(n.melds)&&Array.isArray(n.wall))}
function guestMsg(d){if(!d||d.t!=='state'||typeof d.s!=='string'||d.s.length>300000||typeof d.you!=='string'||!/^g-[a-z0-9]{10}$/.test(d.you))return;
 let ns;try{ns=scrub(JSON.parse(d.s))}catch(e){return}if(!okState(ns))return;
 clearTimeout(loadT);lastMsg=Date.now();uid=d.you;if(S&&ns.seq<S.seq&&ns.seq>2)return;S=ns;if(!S.ack||typeof S.ack!=='object')S.ack={};
 if(pending&&(S.ack[uid]||0)>=pending.n)pending=null;try{render()}catch(e){lobMsg('Something went wrong showing this table','Try reloading the page.')}}
function sendAct(a){if(!S)return;sel=-1;
 if(amHost()){if(act(S,mySeat(),a,myId())){commit();drive()}else render();return}
 if(pending)return;if(!hostConn||!hostConn.open){toast('Not connected to the host yet.');return}
 const n=(S.ack[uid]||0)+1;pending={n};render();try{hostConn.send({t:'act',n,a})}catch(e){pending=null;render();return}
 setTimeout(()=>{if(pending&&pending.n===n){pending=null;render()}},10000)}

function drive(){clearTimeout(driveT);if(!S||!amHost()||S.phase!=='play')return;
 if(S.stage==='claim'){if(botAct(S,Date.now())){commit();return drive()}
  driveT=setTimeout(()=>{if(S&&S.stage==='claim'&&claimDone(S,Date.now())){resolveClaim(S);commit()}drive()},Math.max(60,S.claim.until-Date.now()+40));return}
 if(S.seats[S.turn]&&S.seats[S.turn].bot)driveT=setTimeout(()=>{if(S&&botAct(S,Date.now()))commit();drive()},Math.max(750,dealStart+WASH_MS+900-Date.now()))}
function closeTable(){clearTimeout(driveT);clearTimeout(loadT);clearTimeout(retryT);killPeer();S=null;code=null;pending=null;sel=-1;local=false;hosting=false}
function show(game){$('#home').hidden=game;$('#game').hidden=!game;$('#leaveBtn').hidden=!game;if(!game){$('#tinfo').innerHTML='';renderHome()}}

/* ---------- rendering ---------- */
function meldsHTML(s){return S.melds[s].map(m=>`<span class="meld">${m.tiles.map((k,i)=>m.c&&(i===0||i===3)?BACK:tile(k)).join('')}</span>`).join('')}
function plate(s,pos){const sw=seatWind(S,s),n=S.hands?S.hands[s].length:0;
 return `<div class="pl ${pos} ${S.phase==='play'&&S.turn===s?'on':''}"><div class="who"><span class="wd" title="${WN[sw]} seat">${WCH[sw]}</span><b>${esc(nameOf(s))}</b>${s===S.dealer?'<i class="dl">Dealer</i>':''}</div>
 <div class="sc">${S.scores[s]} pts · ${n} in hand</div><div class="backs">${BACK.repeat(n)}</div><div class="melds">${meldsHTML(s)}</div></div>`}
let dropTot=null,dropHand=null,dropNow=false,riseSeen='';
function dropCheck(){const tot=S.disc.reduce((a,d)=>a+d.length,0);dropNow=dropHand===S.hand&&tot>dropTot&&!!S.lastDisc;dropTot=tot;dropHand=S.hand}
/* spot grids: [columns, rows, first..last excluded column, first..last excluded row] (the compass sits in the excluded block) */
const PHONE=matchMedia('(max-width:760px) and (max-aspect-ratio:1/1)'),GRID_DESK=[14,7,5,8,2,4],GRID_PHONE=[10,11,3,6,3,7];
function spotXY(p){if(typeof p.i!=='number')return{x:+p.x||50,y:+p.y||50};
 const [C,Rw,c0,c1,r0,r1]=PHONE.matches?GRID_PHONE:GRID_DESK;let list=spotXY[C];
 if(!list){list=spotXY[C]=[];for(let r=0;r<Rw;r++)for(let c=0;c<C;c++)if(!(c>=c0&&c<=c1&&r>=r0&&r<=r1))list.push([c,r])}
 let c,r;const n=list.length;if(p.i<n){[c,r]=list[p.i]}else{const q=list[(p.i-n)%n];c=Math.min(C-1.5,q[0]+.5);r=Math.min(Rw-1.5,q[1]+.5)}
 const jx=Math.max(-1,Math.min(1,+p.jx||0)),jy=Math.max(-1,Math.min(1,+p.jy||0));
 return{x:(c+.5+jx*.13)/C*100,y:(r+.5+jy*.09)/Rw*100}}
function pondHTML(base){const P=S.pond||[],n=P.length,claim=S.stage==='claim'&&S.lastDisc,ld=S.lastDisc;
 const from=ld?(ld.from-base+4)%4:0,fx=[0,520,0,-520][from],fy=[560,0,-560,0][from];
 return `<div class="pond" aria-label="Discarded tiles">${P.map((p,i)=>{const last=i===n-1&&ld&&p.k===ld.k,xy=spotXY(p),r=Math.max(-10,Math.min(10,+p.r||0));
  return `<span class="t pt${last&&claim?' last':''}${last&&dropNow?' land':''}" role="img" aria-label="${tname(p.k)}" title="${tname(p.k)}" style="left:${xy.x.toFixed(2)}%;top:${xy.y.toFixed(2)}%;--r:${r}deg${last?`;--fx:${fx}%;--fy:${fy}%`:''}">${FACE[p.k]||''}</span>`}).join('')}</div>`}
PHONE.addEventListener('change',()=>{if(S)render()});
function pool(s,cls){const last=S.lastDisc&&S.lastDisc.from===s&&S.stage==='claim',n=S.disc[s].length,drop=dropNow&&S.lastDisc.from===s&&S.disc[s][n-1]===S.lastDisc.k;
 return `<div class="pool ${cls}">${S.disc[s].map((k,i)=>tile(k,(last&&i===n-1?'last ':'')+(drop&&i===n-1?'drop':''))).join('')}</div>`}
/* the four walls: 68 stacks, two high, 17 per seat; the dealer's wall is used last */
function wallSide(seat,pos){const n=S.wall.length,r=Math.ceil(n/2),odd=n%2,o=((seat-S.dealer+4)%4)*17;let h='';
 for(let j=0;j<17;j++){const i=o+(pos===0||pos===3?16-j:j);h+=i<r?`<i${odd&&i===r-1?' class="one"':''}></i>`:'<i class="gone"></i>'}
 return `<div class="wall w${pos}" aria-hidden="true">${h}</div>`}
function dialHTML(base){const tp=S.phase==='end'&&S.result&&S.result.type==='win'?S.result.seat:S.turn,pos=(tp-base+4)%4;
 return `<div class="dial" style="--a:${[180,90,0,270][pos]}deg" role="img" aria-label="${esc(nameOf(tp))}'s turn">${[0,1,2,3].map(k=>{const s=(base+k)%4;return `<span class="cw p${k}${s===tp?' on':''}">${WCH[seatWind(S,s)]}</span>`}).join('')}<i class="needle"></i></div>`}
const ab=(a,label,cls='')=>`<button class="btn ${cls}" data-a="${esc(JSON.stringify(a))}">${label}</button>`;
function actionsHTML(me){if(me<0)return'<span class="msg">You are watching. Take a bot’s seat to play.</span>'+S.seats.map((x,i)=>x&&x.bot?ab({type:'sit',seat:i},'Replace '+BOTN[i],'gh sm'):'').join('');
 if(pending)return'<span class="msg">Sending your move…</span>';
 if(S.stage==='claim'){const o=S.claim.elig[me],who=esc(nameOf(S.lastDisc.from));
  if(o&&!(me in S.claim.resp)){const k=S.lastDisc.k;return `<span class="msg">${who} threw ${tname(k)}. Claim it? <b id="cd"></b></span>`+o.map(x=>x.kind==='win'?ab({type:'claim',kind:'win'},'Mahjong!'):x.kind==='chow'?ab({type:'claim',kind:'chow',opt:x.opt},'Chow '+[x.opt,x.opt+1,x.opt+2].map(t=>tile(t)).join(''),'gh'):ab({type:'claim',kind:x.kind},x.kind==='pong'?'Pung':'Kong','gh')).join('')+ab({type:'claim',kind:'pass'},'Pass','gh')}
  return `<span class="msg">Waiting to see if anyone claims ${who==='You'?'your':who+'’s'} discard… <b id="cd"></b></span>`}
 if(S.turn===me&&S.stage==='discard'){const o=turnOpts(S,me);let h='';
  if(o.win)h+=ab({type:'tsumo'},'Mahjong!');
  o.ankan.forEach(k=>h+=ab({type:'ankan',k},'Kong '+tile(k),'gh'));o.kakan.forEach(k=>h+=ab({type:'kakan',k},'Add to pung '+tile(k),'gh'));
  if(sel>=0)h+=ab({type:'discard',k:handOrder(me)[sel].k},'Discard','gh');
  h+='<button class="btn gh" id="hintBtn">Hint</button>';
  return h+'<span class="msg">Your turn: tap a tile to lift it, tap again to discard.</span>'}
 return `<span class="msg">${esc(nameOf(S.turn))} ${S.turn===me?'':'is'} choosing a discard…</span>`}
/* your tiles stay in whatever order you drag them into; new tiles join at the right-hand end */
let myOrder=null;const orderKey=()=>code+'|'+S.hand+'|'+mySeat(),turnKey=()=>S.hand+'-'+S.wall.length+'-'+S.turn;
function handOrder(me){const h=S.hands[me].slice(),out=[];let nk=null;
 const mine=myOrder&&myOrder.key===orderKey()?myOrder:null;
 if(S.turn===me&&S.stage==='discard'&&S.drawn!=null&&h.includes(S.drawn)&&!(mine&&mine.turn===turnKey())){nk=S.drawn;h.splice(h.indexOf(nk),1)}
 if(mine){const left=h.slice(),ord=[];for(const k of mine.order){const i=left.indexOf(k);if(i>=0){ord.push(k);left.splice(i,1)}}ord.push(...left);h.splice(0,h.length,...ord)}
 h.forEach(k=>out.push({k}));if(nk!=null)out.push({k:nk,n:1});return out}
function setOrder(ks){myOrder={key:orderKey(),turn:turnKey(),order:ks}}
function resultHTML(me){const r=S.result;let h;
 if(r.type==='draw')h='<h2>The wall ran out</h2><p>No winner this hand. The dealer keeps the deal.</p>';
 else h=`<h2>${esc(nameOf(r.seat))} ${r.seat===me?'win':'wins'}!</h2><p>${r.self?'Self-drawn':'On '+esc(nameOf(r.from))+'’s discard'} · ${r.faan} faan</p>
  <div class="rh"><span class="melds" style="--w:34px">${meldsHTML(r.seat)}</span><span class="hs">${r.hand.map(k=>tile(k)).join('')}</span></div>
  <table class="fl"><tbody>${r.lines.map(l=>`<tr><td>${esc(l[0])}</td><td>${l[1]}</td></tr>`).join('')}</tbody></table>`;
 h+=`<div class="tot">${[0,1,2,3].map(i=>{const p=r.pay?r.pay[i]:0;return `<div><span>${esc(nameOf(i))}</span><b>${S.scores[i]}</b><em class="${p>0?'up':p<0?'dn':''}">${p>0?'+':''}${p||''}</em></div>`}).join('')}</div>`;
 h+=me>=0?ab({type:'next'},'Deal the next hand'):'<p>Waiting for a player to deal the next hand.</p>';
 return `<div class="ov"><div class="res">${h}</div></div>`}
function seatsHTML(me){const host=S.host===myId();
 return `<div class="lob"><h2>Table <span class="code">${esc(code||'')}</span></h2>
 <p class="msg">Send friends the invite link (or the code <b class="code">${esc(code||'')}</b>). They type a name and pick a seat; empty seats get bots when the game starts.</p>
 <div class="row" style="justify-content:center"><button class="btn sm" id="copyCode">Copy invite link</button></div>
 <div class="seats">${[0,1,2,3].map(i=>{const x=S.seats[i];let b='';
  if(!x||x.bot&&me<0)b+=ab({type:'sit',seat:i},me>=0?'Move here':'Sit here','sm');
  if(x&&x.uid===myId()&&!host)b+=ab({type:'leave'},'Stand up','gh sm');
  if(host&&!x)b+=ab({type:'bot',seat:i},'Add a bot','gh sm');if(host&&x&&x.bot)b+=ab({type:'unbot',seat:i},'Remove bot','gh sm');
  return `<div class="seat"><span class="wd">${WCH[i]}</span><b>${WN[i]} · ${esc(x?nameOf(i):'Open')}</b><div class="row">${b}</div></div>`}).join('')}</div>
 ${host?ab({type:'start'},'Start the game'):`<p class="msg">${esc((S.seats.find(x=>x&&x.uid===S.host)||{}).name||'The host')} will start the game.</p>`}</div>`}
function render(){if(!S)return;if(drag&&drag.on){drag.later=true;return}const me=mySeat(),b=$('#board');
 $('#tinfo').innerHTML=local?'<span class="msg">Solo practice</span>':`<span class="msg">Table</span> <b class="code">${esc(code||'')}</b>`;
 if(S.phase==='lobby'){b.innerHTML=seatsHTML(me);$('#log').innerHTML='';$('#foot').textContent='';fit();return}
 const base=me>=0?me:0,at=i=>(base+i)%4;
 sounds();dropCheck();
 const dt=Date.now()-dealStart,dl=i=>dt<WASH_MS+1600?` deal" style="--dd:${WASH_MS-200+i*70-dt}ms`:'';
 let hand='';if(me>=0){const can=S.phase==='play'&&S.turn===me&&S.stage==='discard'&&!pending;
  const rk=S.hand+'-'+S.wall.length+'-'+S.turn,rise=S.drawn!=null&&S.turn===me&&rk!==riseSeen;if(rise)riseSeen=rk;
  hand=`<div class="melds mymelds">${meldsHTML(me)}</div><div class="hand" role="group" aria-label="Your hand">${handOrder(me).map((x,i)=>`<button class="t ${i===sel?'sel':''} ${x.n?'new':''} ${x.n&&rise?'rise':''}${dl(i)}" data-h="${i}" data-k="${x.k}" aria-label="${tname(x.k)}${x.n?', just drawn':''}" title="${tname(x.k)}"${can?'':'tabindex="-1"'}>${FACE[x.k]}</button>`).join('')}</div>`}
 const myT=me>=0&&S.phase==='play'&&S.turn===me&&S.stage==='discard',myC=me>=0&&S.phase==='play'&&!!(S.claim&&S.claim.elig&&S.claim.elig[me]&&!(me in S.claim.resp));
 const ytk=myT?S.hand+'-'+S.wall.length+'-'+(S.melds[me]||[]).length:'',ytf=myT&&ytk!==ytSeen;if(myT)ytSeen=ytk;b.classList.toggle('myturn',myT);document.title=(myT?'▶ Your turn · ':myC?'▶ Your call · ':'')+'Mahjong Night';
 const ld=S.stage==='claim'&&S.lastDisc?`<div class="ld">${tile(S.lastDisc.k)}</div>`:'';
 b.innerHTML=(myT?'<i class="rimglow"></i>':'')+plate(at(2),'top')+plate(at(3),'left')+plate(at(1),'right')+
  `<div class="mid"><div class="court">${wallSide(at(2),2)}${wallSide(at(3),3)}<div class="in">${pondHTML(base)}${ytf?'<div class="ytflash" aria-hidden="true">Your turn</div>':''}
  <div class="ctr">${dialHTML(base)}<span class="msg"><b>${S.wall.length}</b> tiles left<br>${WN[S.wind]} round · hand ${S.hand+1}</span></div></div>${wallSide(at(1),1)}${wallSide(at(0),0)}</div></div>
  <div class="me${myT?' myturn':''}${myC?' mycall':''}">${me>=0?`<div class="who"><span class="wd">${WCH[seatWind(S,me)]}</span><b>You</b>${me===S.dealer?'<i class="dl">Dealer</i>':''}<span class="msg">· ${S.scores[me]} pts</span>${myT?'<span class="ytb" role="status">Your turn</span>':myC?'<span class="ytb call" role="status">Your call</span>':'<span class="dragtip msg">Drag tiles to rearrange</span>'}${myOrder&&myOrder.key===orderKey()?'<button class="btn gh sm" id="sortBtn">Sort</button>':''}</div>`:''}
  <div class="acts">${S.phase==='play'?actionsHTML(me):''}</div>${hand}</div>`+(S.phase==='end'?resultHTML(me):'');
 $('#log').innerHTML=S.log.filter(l=>!/^discarded /.test(l.m)).map(l=>`<span>${l.s>=0?esc(nameOf(l.s))+' ':''}${esc(l.m)}</span>`).join('');
 tick();fit()}
function tick(){const cd=$('#cd');if(cd&&S&&S.claim)cd.textContent=Math.max(0,Math.ceil((S.claim.until-Date.now())/1000))+'s';
 const f=$('#foot');if(!f||!S||local)return;
 const stale=!amHost()&&S.phase!=='lobby'&&!(hostConn&&hostConn.open);
 if(stale){const m='Waiting for the host to reconnect…';if(f.textContent!==m)f.textContent=m;return}
 const m=amHost()&&S.phase!=='lobby'?'You are hosting: keep this page open so the game can run.':'';if(f.innerHTML!==m)f.textContent=m}
setInterval(tick,500);
/* fit the table to the window: lay the stage out at up to 1180px wide (1400px when shrunk), then scale it down until it fits
   under the header, so nothing is cut off and nobody needs to zoom. Phones keep full size and may scroll down. */
let ytSeen='';
function fit(){const g=$('#game'),box=$('#fit'),st=box&&box.firstElementChild;if(!st||g.hidden)return;
 const cs=getComputedStyle(g),aw=g.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);if(aw<=0)return;
 const W=st.offsetWidth,H=st.offsetHeight,ah=innerHeight-$('.bar').offsetHeight-parseFloat(cs.paddingTop)-26;
 let s=PHONE.matches?Math.min(aw/W,1.25):Math.min(aw/W,ah/H,1.35);s=Math.max(.3,s);
 st.style.transform=`scale(${s})`;box.style.width=(W*s)+'px';box.style.height=(H*s)+'px'}
if(window.ResizeObserver){const ro=new ResizeObserver(()=>fit());ro.observe($('#fit').firstElementChild);ro.observe($('#game'))}
window.addEventListener('resize',fit);
/* drag to rearrange: press a tile and slide it; works with mouse and touch. Shift+arrow keys move the focused tile. */
let drag=null,dragEnd=0;
document.addEventListener('pointerdown',e=>{const el=e.target.closest('.hand button.t');if(!el||e.button>0||!S||S.phase!=='play')return;
 drag={el,id:e.pointerId,x:e.clientX,y:e.clientY,on:false,later:false}});
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;
 if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;d.on=true;const r=d.el.getBoundingClientRect();
  d.dx=e.clientX-r.left;d.dy=e.clientY-r.top;d.ghost=d.el.cloneNode(true);d.ghost.removeAttribute('data-h');d.ghost.className='t dragghost';
  d.ghost.style.cssText=`--w:${r.width}px;width:${r.width}px;left:${r.left}px;top:${r.top}px`;document.body.appendChild(d.ghost);d.el.classList.add('dragging');sel=-1;
  try{d.el.setPointerCapture(e.pointerId)}catch(x){}}
 e.preventDefault();d.ghost.style.left=(e.clientX-d.dx)+'px';d.ghost.style.top=(e.clientY-d.dy)+'px';
 const hand=d.el.parentElement;let best=null,bd=1e9;
 for(const t of hand.querySelectorAll('button.t')){if(t===d.el)continue;const r=t.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dd=Math.hypot(e.clientX-cx,(e.clientY-cy)*1.6);if(dd<bd){bd=dd;best={t,after:e.clientX>cx}}}
 if(best){const ref=best.after?best.t.nextSibling:best.t;if(ref!==d.el&&ref!==d.el.nextSibling)hand.insertBefore(d.el,ref)}},{passive:false});
function dragStop(e){if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(!d.on)return;
 d.ghost.remove();d.el.classList.remove('dragging');dragEnd=Date.now();
 if(S&&S.phase==='play'&&mySeat()>=0){setOrder([...d.el.parentElement.querySelectorAll('button.t')].map(t=>+t.dataset.k));sfx('tick')}render()}
document.addEventListener('pointerup',dragStop);document.addEventListener('pointercancel',dragStop);
document.addEventListener('click',e=>{if(Date.now()-dragEnd<350&&e.target.closest('.hand')){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('keydown',e=>{const el=e.target.closest&&e.target.closest('.hand button.t');if(!el||!e.shiftKey||!/^Arrow(Left|Right)$/.test(e.key)||!S)return;
 e.preventDefault();const ho=handOrder(mySeat()).map(x=>x.k),i=+el.dataset.h,j=i+(e.key==='ArrowLeft'?-1:1);if(j<0||j>=ho.length)return;
 [ho[i],ho[j]]=[ho[j],ho[i]];setOrder(ho);if(sel===i)sel=j;render();const nb=document.querySelector(`.hand [data-h="${j}"]`);nb&&nb.focus()});
/* the wash: face-down tiles swirl over the felt, gather into four walls, then the hand deals in */
let dealStart=0,washT=0;const WASH_MS=2500,calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function newHand(){sfx('shuffle');if(calm())return;dealStart=Date.now();wash()}
function wash(){const fx=$('#fx');if(!fx)return;clearTimeout(washT);const N=44,P=v=>v.toFixed(1)+'%',D=v=>(v|0)+'deg',r=Math.random;let h='';
 for(let i=0;i<N;i++){const side=i%4,k=(i/4|0)/((N/4)-1),a=r()*6.283,b=a+2+r()*2,rr=12+r()*24;
  const xe=side===0||side===2?22+k*56:side===1?88:12,ye=side===1||side===3?20+k*60:side===0?86:14;
  h+=`<i class="t back wt" style="--x0:${P(8+r()*84)};--y0:${P(8+r()*84)};--x1:${P(50+Math.cos(a)*rr*1.4)};--y1:${P(50+Math.sin(a)*rr)};--x2:${P(50+Math.cos(b)*rr)};--y2:${P(50+Math.sin(b)*rr*.8)};--xe:${P(xe)};--ye:${P(ye)};--r0:${D(r()*360)};--r1:${D(r()*360+180)};--r2:${D(r()*360+400)};--re:${side%2?'90deg':'0deg'};--d:${(r()*.25).toFixed(2)}s"></i>`}
 fx.innerHTML=h;fx.classList.add('on');washT=setTimeout(()=>{fx.classList.remove('on');fx.innerHTML=''},WASH_MS+300)}

/* ---------- sound: T-STUDIO tile recordings, layered clicks, and a synth fallback ---------- */
//SFX-START
let AC=null,sndOn=true,prevSig=null,vol=.8,pack='mix',voices=true;
try{sndOn=localStorage.getItem('mjsnd')!=='0';voices=localStorage.getItem('mjvoice')!=='0';pack=localStorage.getItem('mjpack')||'mix';const v=localStorage.getItem('mjvol');if(v!=null)vol=+v}catch(e){}
if(!['mix','real','bright'].includes(pack))pack='mix';if(!(vol>=0&&vol<=1))vol=.8;
const R=(a,b)=>a+Math.random()*(b-a),pick4=()=>'tile'+(1+Math.floor(Math.random()*4));
const BUF={};let decoding=false;
function loadSamples(){if(window.MJ_SND||document.getElementById('sndjs'))return;const s=document.createElement('script');s.id='sndjs';s.src='sounds.js';s.onload=decodeAll;document.head.appendChild(s)}
function decodeAll(){if(decoding||!AC||!window.MJ_SND)return;decoding=true;
 for(const[n,b]of Object.entries(window.MJ_SND)){let bin;try{bin=Uint8Array.from(atob(b),c=>c.charCodeAt(0))}catch(e){continue}
  AC.decodeAudioData(bin.buffer).then(buf=>{const d=buf.getChannelData(0),sr=buf.sampleRate,W=sr*.005|0;let pk=0;for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));
   let on=0;while(on<d.length&&Math.abs(d[on])<pk*.05)on++;const hits=[];let last=-1e9;
   for(let i=on;i<d.length;i+=W){let m=0;for(let j=i;j<i+W&&j<d.length;j++)m=Math.max(m,Math.abs(d[j]));if(m>pk*.45&&i-last>sr*.035){hits.push((i-on)/sr);last=i}}
   BUF[n]={buf,on:Math.max(0,on/sr-.004),hits,pk}}).catch(()=>{})}}
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}decodeAll()}if(AC.state==='suspended')AC.resume().catch(()=>{});return AC}
const BUS=new WeakMap();
function bus(a){let b=BUS.get(a);if(b)return b;
 const master=a.createGain();master.gain.value=vol;master.connect(a.destination);
 const comp=a.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=5;comp.attack.value=.001;comp.release.value=.1;comp.connect(master);
 const dry=a.createGain();dry.gain.value=1;dry.connect(comp);
 const len=a.sampleRate*.28|0,ir=a.createBuffer(2,len,a.sampleRate);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){lp=lp*.5+(Math.random()*2-1)*.5;d[i]=lp*Math.pow(1-i/len,3.5)*(i<a.sampleRate*.005?.2:1)}}
 const cv=a.createConvolver();cv.buffer=ir;const wet=a.createGain();wet.gain.value=.12;dry.connect(cv);cv.connect(wet);wet.connect(comp);
 const n=a.createBuffer(1,a.sampleRate*2|0,a.sampleRate),nd=n.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
 b={in:dry,master,noise:n};BUS.set(a,b);return b}
function pan(a,t,p){const s=a.createStereoPanner?a.createStereoPanner():null;if(!s)return bus(a).in;s.pan.setValueAtTime(p,t);s.connect(bus(a).in);return s}
/* play a recording; returns the times (s, after t) of its tile hits */
function smp(a,t,name,o){const B=BUF[name];if(!B)return null;o=o||{};const rate=o.rate||1,s=a.createBufferSource();s.buffer=B.buf;s.playbackRate.value=rate;
 const v=a.createGain(),g=(o.g||1)*.85/B.pk;v.gain.setValueAtTime(g,t);
 if(o.dur){v.gain.setValueAtTime(g,t+Math.max(.05,o.dur-.35));v.gain.linearRampToValueAtTime(0,t+o.dur)}
 s.connect(v).connect(pan(a,t,o.pan==null?R(-.2,.2):o.pan));s.start(t,B.on+(o.off||0));s.stop(t+(o.dur||B.buf.duration/rate)+.05);
 return B.hits.map(h=>(h-(o.off||0))/rate).filter(h=>h>=0&&(!o.dur||h<o.dur))}
function mode(a,out,t,f,g,dec){const o=a.createOscillator();o.frequency.value=f;const v=a.createGain();
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.0006);v.gain.exponentialRampToValueAtTime(.0001,t+dec);o.connect(v).connect(out);o.start(t);o.stop(t+dec+.02)}
function noise(a,out,t,type,f,q,g,att,dec){const s=a.createBufferSource();s.buffer=bus(a).noise;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
 const v=a.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+att);v.gain.exponentialRampToValueAtTime(.0001,t+att+dec);
 s.connect(fl).connect(v).connect(out);s.start(t,R(0,1.5));s.stop(t+att+dec+.03)}
/* synthesised tile contact: ringing resin block, a contact click, and on felt a damped thud */
const MODES=[[1,1,.045],[1.59,.62,.032],[2.37,.4,.022],[3.29,.24,.015],[4.43,.13,.01]];
function hit(a,t,o){const g=(o.g||1)*4.5,p=(o.pitch||1)*R(.95,1.05),br=o.bright==null?1:o.bright,felt=!!o.felt,out=pan(a,t,o.pan==null?R(-.25,.25):o.pan);
 const base=(felt?2700:3400)*p,damp=felt?.55:1;
 MODES.forEach(([m,amp,dec],i)=>mode(a,out,t,Math.min(17000,base*m*R(.985,1.015)),g*.2*amp*(i?Math.pow(br,i*.7):1)*(felt?.75:1),dec*damp*R(.85,1.15)));
 noise(a,out,t,'highpass',felt?3400:5200,.7,g*(felt?.26:.36)*br,.0003,felt?.005:.0035);
 if(felt){mode(a,out,t,R(210,260)*p,g*.18,.04);noise(a,out,t,'lowpass',600,.8,g*.14,.001,.025)}}
function swish(a,t,dur,g,f){const s=a.createBufferSource();s.buffer=bus(a).noise;s.loop=true;const fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f||1400;fl.Q.value=.6;
 const v=a.createGain();v.gain.setValueAtTime(0,t);for(let x=0;x<dur;x+=.045){v.gain.linearRampToValueAtTime(g*Math.sin(Math.PI*Math.min(1,x/dur))*R(.45,1),t+x)}
 v.gain.linearRampToValueAtTime(0,t+dur);s.connect(fl).connect(v).connect(pan(a,t,0));s.start(t,R(0,1));s.stop(t+dur+.05)}
/* the crisp layer: the bright recorded click plus a high synthetic tick, landed on a hit */
function crisp(a,t,g,p){if(BUF.tile0)smp(a,t,'tile0',{g:.55*g,rate:R(1.15,1.35),pan:p});hit(a,t,{g:.07*g,pitch:1.25,bright:1,pan:p})}
/* a recording pitched up, with a crisp click on every tile hit in it */
function layered(a,t,name,o){const p=o.pan==null?R(-.2,.2):o.pan,hs=smp(a,t,name,Object.assign({},o,{pan:p}));if(hs)hs.slice(0,8).forEach(h=>crisp(a,t+h,o.cg||1,p));return hs}
/* tile-only stand-ins for the voiced clips: recorded tiles started right at their hit */
function hitOff(n){const B=BUF[n];return B&&B.hits.length?Math.max(0,B.hits[B.hits.length-1]-.006):0}
function tseq(a,t,n,cr,gap,g){gap=gap||.075;g=g||.7;let tt=t;for(let i=0;i<n;i++){const nm=pick4(),p=R(-.25,.25);
 if(cr){const r=R(1.28,1.42);smp(a,tt,nm,{g,rate:r,off:hitOff(nm),pan:p});crisp(a,tt+.004,.8,p)}else smp(a,tt,nm,{g,rate:R(1.02,1.1),off:hitOff(nm),pan:p});tt+=gap*R(.85,1.15)}return tt}
const P={
 mix:{
  pick:(a,t)=>crisp(a,t,1.7,0),
  discard:(a,t)=>layered(a,t,pick4(),{g:.8,rate:R(1.22,1.32),cg:1}),
  draw:(a,t)=>layered(a,t,pick4(),{g:.45,rate:R(1.3,1.4),cg:.6,pan:0}),
  pung:(a,t)=>voices?layered(a,t,'pung',{g:.85,rate:1.18,cg:.8}):tseq(a,t,3,true),
  chow:(a,t)=>voices?layered(a,t,'chow',{g:.85,rate:1.18,cg:.8}):tseq(a,t,3,true,.09),
  kong:(a,t)=>voices?layered(a,t,'kong',{g:.9,rate:1.15,cg:.9}):tseq(a,t,4,true,.065),
  turn:(a,t)=>{crisp(a,t,1.1,0);crisp(a,t+.12,.9,0)},
  ping:(a,t)=>{for(let i=0;i<3;i++)crisp(a,t+i*.07,.7,0)},
  win:(a,t)=>{if(!voices){const e=tseq(a,t,10,true,.028,.55);layered(a,e+.12,pick4(),{g:1,rate:1.15,cg:1.2,pan:0});return}layered(a,t,'chow',{g:.8,rate:1.28,cg:.8,pan:-.35});layered(a,t+.2,'kong',{g:.85,rate:1.25,cg:.8,pan:.35});layered(a,t+.5,pick4(),{g:1,rate:1.15,cg:1.2,pan:0})},
  lose:(a,t)=>smp(a,t,'shuffle',{g:.4,rate:1.12,off:.5,dur:1}),
  shuffle:(a,t)=>smp(a,t,'shuffle',{g:.75,rate:1.12,dur:3.1,pan:0})},
 real:{
  pick:(a,t)=>smp(a,t,'tile0',{g:.5,rate:R(1,1.08),pan:0}),
  discard:(a,t)=>smp(a,t,pick4(),{g:.9,rate:R(.98,1.06)}),
  draw:(a,t)=>smp(a,t,pick4(),{g:.5,rate:R(1.04,1.1),pan:0}),
  pung:(a,t)=>voices?smp(a,t,'pung',{g:.9}):tseq(a,t,3,false),chow:(a,t)=>voices?smp(a,t,'chow',{g:.9}):tseq(a,t,3,false,.09),kong:(a,t)=>voices?smp(a,t,'kong',{g:.9}):tseq(a,t,4,false,.065),
  turn:(a,t)=>{smp(a,t,'tile0',{g:.35,rate:.9,pan:0});smp(a,t+.13,'tile0',{g:.3,rate:.9,pan:0})},
  ping:(a,t)=>{for(let i=0;i<3;i++)smp(a,t+i*.075,'tile0',{g:.45,rate:1.2,pan:0})},
  win:(a,t)=>{if(!voices){const e=tseq(a,t,10,false,.028,.6);smp(a,e+.12,pick4(),{g:1,pan:0});return}smp(a,t,'chow',{g:.85,rate:1.05,pan:-.35});smp(a,t+.24,'kong',{g:.9,pan:.35});smp(a,t+.55,pick4(),{g:1,pan:0})},
  lose:(a,t)=>smp(a,t,'shuffle',{g:.4,off:.5,dur:1}),
  shuffle:(a,t)=>smp(a,t,'shuffle',{g:.75,dur:3.4,pan:0})},
 bright:{
  pick:(a,t)=>hit(a,t,{g:.6,pitch:1.35,bright:.9,pan:0}),
  discard:(a,t)=>{hit(a,t,{g:1,felt:true,pitch:1.3});hit(a,t+R(.03,.04),{g:.2,felt:true,pitch:1.3,bright:.6})},
  draw:(a,t)=>{swish(a,t,.13,.05,1800);hit(a,t+.12,{g:.32,pitch:1.3,bright:.85,pan:0})},
  pung:(a,t)=>{for(let i=0;i<3;i++)hit(a,t+i*R(.06,.075),{g:.85,pitch:1.25})},
  chow:(a,t)=>{for(let i=0;i<3;i++)hit(a,t+i*R(.06,.075),{g:.8,pitch:1.2+i*.06})},
  kong:(a,t)=>{for(let i=0;i<4;i++)hit(a,t+i*R(.055,.07),{g:.62,pitch:1.25})},
  turn:(a,t)=>{hit(a,t,{g:.5,pitch:1.1,bright:.6,felt:true,pan:0});hit(a,t+.12,{g:.42,pitch:1.1,bright:.55,felt:true,pan:0})},
  ping:(a,t)=>{for(let i=0;i<3;i++)hit(a,t+i*.07,{g:.55,pitch:1.5,pan:0})},
  win:(a,t)=>{for(let i=0;i<14;i++)hit(a,t+i*R(.019,.026),{g:R(.4,.55),pitch:1.25+i*.01,pan:-.6+i*.09});hit(a,t+.38,{g:.75,felt:true,pitch:1.2,pan:0})},
  lose:(a,t)=>{swish(a,t,.45,.06,1400);for(let i=0;i<8;i++)hit(a,t+R(.05,.42),{g:R(.2,.4),pitch:R(1.2,1.5),bright:.8})},
  shuffle:(a,t)=>{const D=1.9;swish(a,t,D,.08,1500);for(let i=0;i<85;i++){const x=Math.random()*D;hit(a,t+x,{g:R(.12,.5)*(.3+.7*Math.sin(Math.PI*x/D)),pitch:R(1.2,1.7),bright:R(.6,1),felt:Math.random()<.3})}}}};
const ALIAS={tick:'pick',clack:'discard',slide:'draw',meld:'pung'};
function play(n,delay,force){const a=AC;if(!a||a.state!=='running'||(!sndOn&&!force))return;n=ALIAS[n]||n;
 const set=(pack!=='bright'&&BUF.tile1&&BUF.tile0)?P[pack]:P.bright;try{(set[n]||P.bright[n])(a,a.currentTime+.015+(delay||0))}catch(e){}}
//SFX-END
function sfx(n,delay){play(n,delay,false)}
function sig(){const me=mySeat(),play=S.phase==='play';return{key:(local?'L':'')+code,hand:S.hand,phase:S.phase,
 disc:S.disc?S.disc.reduce((a,d)=>a+d.length,0):0,ml:S.melds?S.melds.map(ms=>ms.map(m=>m.t[0]).join('')).join('|'):'',
 myturn:play&&S.stage==='discard'&&S.turn===me&&S.drawn!=null,myclaim:!!(play&&S.claim&&S.claim.elig[me]&&!(me in S.claim.resp)),
 res:S.result?(S.result.type==='win'?(S.result.seat===me?'me':'other'):'draw'):null}}
function meldKind(a,b){const A=a.split('|'),B=b.split('|');for(let s=0;s<A.length;s++)if(A[s]!==B[s]){const x=A[s]||'',y=B[s]||'';let i=0;while(i<x.length&&x[i]===y[i])i++;return{p:'pung',c:'chow',k:'kong'}[x[i]]||'pung'}return null}
function sounds(){const n=sig(),p=prevSig;prevSig=n;if(!p||p.key!==n.key){if(n.phase==='play'&&n.disc===0)newHand();return}
 if(n.phase==='play'&&(p.phase!=='play'||p.hand!==n.hand))return newHand();
 if(n.res&&!p.res)return sfx(n.res==='me'?'win':'lose');
 const mk=n.ml!==p.ml?meldKind(n.ml,p.ml):null;if(mk)sfx(mk);else if(n.disc>p.disc)sfx('discard');
 if(n.myclaim&&!p.myclaim)sfx('ping',.15);
 if(n.myturn&&!p.myturn){sfx('draw',.2);sfx('turn',.5);try{navigator.vibrate&&navigator.vibrate(120)}catch(e){}}}
/* sound panel */
function syncSnd(){$('#sndOnIn').checked=sndOn;$('#voiceIn').checked=voices;$('#volIn').value=vol;document.querySelectorAll('input[name=pack]').forEach(r=>r.checked=r.value===pack);
 $('#sndBtn').textContent=sndOn?'Sound':'Sound off';try{localStorage.setItem('mjsnd',sndOn?'1':'0');localStorage.setItem('mjpack',pack);localStorage.setItem('mjvoice',voices?'1':'0');localStorage.setItem('mjvol',vol)}catch(e){}
 if(AC){const b=BUS.get(AC);if(b)b.master.gain.setTargetAtTime(vol,AC.currentTime,.02)}}
syncSnd();
function sndPanel(open){$('#sndPanel').hidden=!open;$('#sndBtn').setAttribute('aria-expanded',open);if(open){ac();loadSamples()}}
$('#sndBtn').onclick=e=>{e.stopPropagation();sndPanel($('#sndPanel').hidden)};
$('#sndOnIn').onchange=e=>{sndOn=e.target.checked;syncSnd();if(sndOn){ac();play('discard',.05)}};
$('#volIn').oninput=e=>{vol=+e.target.value;syncSnd()};
$('#voiceIn').onchange=e=>{voices=e.target.checked;syncSnd();ac();play('pung',.05,true)};
$('#volIn').onchange=()=>play('discard',0,true);
document.querySelectorAll('input[name=pack]').forEach(r=>r.onchange=()=>{pack=r.value;syncSnd();ac();play('discard',.05,true)});
$('#sndPanel').addEventListener('click',e=>{const b=e.target.closest('[data-try]');if(b){ac();play(b.dataset.try,.02,true)}});
document.addEventListener('click',e=>{if(!$('#sndPanel').hidden&&!e.target.closest('#sndPanel,#sndBtn'))sndPanel(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sndPanel').hidden){sndPanel(false);$('#sndBtn').focus()}});
document.addEventListener('pointerdown',()=>{if(sndOn)ac()},true);
document.addEventListener('keydown',()=>{if(sndOn)ac()},true);
setTimeout(loadSamples,400);

/* ---------- events ---------- */
document.addEventListener('click',e=>{const t=e.target;
 const a=t.closest('[data-a]');if(a){const x=JSON.parse(a.dataset.a);if(x.type==='sit'&&!local)needName(n=>sendAct({...x,name:n}));else sendAct(x);return}
 const h=t.closest('[data-h]');if(h&&S){const me=mySeat(),i=+h.dataset.h;if(!(S.phase==='play'&&S.turn===me&&S.stage==='discard')||pending)return;
  if(sel===i)sendAct({type:'discard',k:+h.dataset.k});else{sel=i;sfx('tick');render();const nb=document.querySelector(`[data-h="${i}"]`);nb&&nb.focus()}return}
 if(t.closest('#hintBtn')&&S){const me=mySeat();if(me<0||S.turn!==me||S.stage!=='discard')return;
  if(turnOpts(S,me).win){toast('Your hand is complete: press Mahjong! to win.');return}
  const k=pickDiscard(S,me),ho=handOrder(me);let i=-1;for(let j=ho.length-1;j>=0;j--)if(ho[j].k===k){i=j;break}
  sel=i;render();toast('Hint: throw the '+tname(k)+'. It is the tile helping you least. Tap it again to discard.');const nb=document.querySelector(`[data-h="${i}"]`);nb&&nb.focus();return}
 if(t.closest('#sortBtn')){myOrder=null;render();return}
 if(t.closest('#copyCode')&&code){const u=inviteURL(code);if(navigator.share&&matchMedia('(pointer:coarse)').matches)navigator.share({title:'Mahjong Night',text:'Join my mahjong table',url:u}).catch(()=>{});else navigator.clipboard.writeText(u).then(()=>toast('Invite link copied'),()=>toast('Invite link: '+u));return}});
let nameCb=null;
function myName(){try{return cleanName(localStorage.getItem('mjname'))}catch(e){return''}}
function setName(n){n=cleanName(n);if(!n)return'';try{localStorage.setItem('mjname',n)}catch(e){}$('#nameIn').value=n;
 if(S&&!local&&mySeat()>=0&&S.seats[mySeat()].name!==n)sendAct({type:'name',name:n});return n}
function needName(cb){const n=myName();if(n)return cb(n);nameCb=cb;$('#nameDlg').hidden=false;$('#ndIn').value='';$('#ndIn').focus()}
$('#ndF').onsubmit=e=>{e.preventDefault();const n=setName($('#ndIn').value);if(!n){$('#ndIn').focus();return}$('#nameDlg').hidden=true;const cb=nameCb;nameCb=null;cb&&cb(n)};
$('#ndCancel').onclick=()=>{$('#nameDlg').hidden=true;nameCb=null};
$('#nameDlg').addEventListener('keydown',e=>{if(e.key==='Escape'){$('#nameDlg').hidden=true;nameCb=null}});
$('#nameIn').value=myName();
$('#nameF').onsubmit=e=>{e.preventDefault();const n=setName($('#nameIn').value);toast(n?'Saved. Friends will see you as '+n+'.':'Type a name first.')};
$('#newBtn').onclick=()=>needName(()=>startHost(genCode(),null));
$('#joinF').onsubmit=e=>{e.preventDefault();const c=$('#joinIn').value.trim().toUpperCase();if(!CODE_RE.test(c)){toast('Codes are five letters.');return}joinTable(c)};
$('#resumeBtn').onclick=()=>{const v=savedHost();if(v)startHost(v.code,v)};
$('#resumeDrop').onclick=()=>{ls.del('mjhost');renderHome()};
$('#soloBtn').onclick=()=>{closeTable();local=true;S=newTable('me');S.seats=[{uid:'me'},{bot:true},{bot:true},{bot:true}];deal(S);show(true);setHash(null);render();drive()};
$('#leaveBtn').onclick=()=>{if(S&&!local&&!hosting&&S.phase==='lobby'&&mySeat()>=0&&hostConn&&hostConn.open)sendAct({type:'leave'});
 if(hosting&&!confirm('Close your table? Everyone at it will be disconnected.'))return;if(hosting)ls.del('mjhost');setTimeout(()=>{closeTable();show(false);setHash(null)},hosting?0:150)};
function set3d(on){document.documentElement.classList.toggle('d3',on);$('#d3Btn').setAttribute('aria-pressed',on);$('#d3Btn').textContent=on?'3D view':'Flat view';try{localStorage.setItem('mj3d',on?'1':'0')}catch(e){}}
let d3=true;try{d3=localStorage.getItem('mj3d')!=='0'}catch(e){}set3d(d3);
$('#d3Btn').onclick=()=>{d3=!d3;set3d(d3)};
function csSet(open){$('#cs').hidden=!open;$('#csBtn').setAttribute('aria-expanded',open);document.body.classList.toggle('csopen',open);if(open)$('#csClose').focus();else $('#csBtn').focus()}
$('#csBtn').onclick=()=>csSet($('#cs').hidden);$('#csClose').onclick=()=>csSet(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#guide').hidden&&!$('#cs').hidden)csSet(false)});
let gi=0,gOpener=null;const GN=6;
function gShow(i){gi=Math.max(0,Math.min(GN-1,i));document.querySelectorAll('[data-gs]').forEach(s=>s.hidden=+s.dataset.gs!==gi);
 document.querySelectorAll('[data-gt]').forEach(b=>b.setAttribute('aria-selected',+b.dataset.gt===gi));
 $('#gPrev').disabled=gi===0;$('#gNext').textContent=gi===GN-1?'Done':'Next';$('.gbox').scrollTop=0}
function gOpen(i){gOpener=document.activeElement;$('#guide').hidden=false;gShow(i);$('#gClose').focus()}
function gCloseF(){$('#guide').hidden=true;gOpener&&gOpener.focus&&gOpener.focus()}
document.addEventListener('click',e=>{const g=e.target.closest('[data-guide]');if(g){gOpen(+g.dataset.guide);return}
 const t=e.target.closest('[data-gt]');if(t){gShow(+t.dataset.gt);return}
 if(e.target.id==='guide')gCloseF()});
$('#gClose').onclick=gCloseF;$('#gPrev').onclick=()=>gShow(gi-1);$('#gNext').onclick=()=>gi===GN-1?gCloseF():gShow(gi+1);
document.addEventListener('keydown',e=>{if($('#guide').hidden)return;if(e.key==='Escape')gCloseF();else if(e.key==='ArrowRight'&&!e.target.closest('input'))gShow(gi+1);else if(e.key==='ArrowLeft')gShow(gi-1)});
function route(){const m=/^#t=([A-Z]{5})$/.exec(location.hash);if(!m||m[1]===code)return;const c=m[1],v=savedHost();
 if(v&&v.code===c)startHost(c,v);else joinTable(c)}
window.addEventListener('hashchange',route);
renderHome();route();
}
