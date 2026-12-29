/* QC Arknights log trên điện thoại: giả lập giờ, Drive (Apps Script) và trạng thái A9, chặn mạng thật. Ảnh ở _tmp/log-*.png, xem xong thì xóa. */
import {spawn} from'node:child_process';import http from'node:http';import{readFileSync,writeFileSync,existsSync,mkdirSync}from'node:fs';import{createHash}from'node:crypto';
if(!process.argv[2]){const r=await Promise.all(['a','b','c'].map(x=>new Promise(ok=>{const c=spawn(process.execPath,[process.argv[1],x]);let o='';c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('close',k=>{console.log('--- '+x+'\n'+o.trim());ok(k)})})));process.exit(r.some(Boolean)?1:0)}
const w=t=>new Promise(r=>setTimeout(r,t)),REPO=process.cwd().replace(/\\/g,'/')+'/',S=REPO+'_tmp';mkdirSync(S,{recursive:true});
const TY={html:'text/html; charset=utf-8',js:'application/javascript',png:'image/png',svg:'image/svg+xml',webmanifest:'application/json'};
const srv=http.createServer((q,r)=>{const p=new URL(q.url,'http://x').pathname.slice(1)||'index.html',f=REPO+'www/'+p;if(!existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[f.split('.').pop()]||'text/plain','Cache-Control':'no-store'});r.end(readFileSync(f))});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const BASE='http://127.0.0.1:'+srv.address().port+'/';
const CHROME=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p));
const PAIR='ab'.repeat(32),CH=createHash('sha256').update(PAIR).digest('hex'),p2=n=>('0'+n).slice(-2);
const day0=new Date();day0.setHours(0,0,0,0);const at=(o,h,m)=>new Date(day0.getFullYear(),day0.getMonth(),day0.getDate()+o,h,m).getTime();
const mk=(o,h,m,x='')=>{const d=new Date(at(o,h,m));return{id:'id'+d.getTime(),mimeType:'image/png',name:`ghep_${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}_${p2(h)}${p2(m)}10_${x}.png`}};
const all=[];for(let o=-16;o<=0;o++)[0,5,8,13,16,21].forEach((h,i)=>{if(o===0&&h>8)return;if(o===-1&&h===16)return;all.push(mk(o,h,1+i%3,o===-2&&h>=13?'THIEUANH_STOPPED_':o===-1&&h===0?'MORALE-SHAMARE-59_DIS-F2-Weedy_':''))});
const M={status:null,errors:null,posts:[],puts:[],lists:0,mail:null};
const p=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+S+'/prof'+process.argv[2]+Date.now(),'about:blank']);
const wsu=await new Promise(r=>{let b='';p.stderr.on('data',d=>{b+=d;const m=/ws:\/\/\S+/.exec(b);if(m)r(m[0])})});
const ws=new WebSocket(wsu);await new Promise(r=>ws.onopen=r);let n=0;const q={},H={};ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)q[m.id](m);else H[m.sessionId]?.(m)};const send=(method,params={},sessionId)=>new Promise(r=>{q[++n]=r;ws.send(JSON.stringify({id:n,method,params,sessionId}))});
let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'DAT ':'LOI ',t,x)};
async function page(W,Ht,skin,mobile=true){
  const ctx=(await send('Target.createBrowserContext')).result.browserContextId,t=(await send('Target.createTarget',{url:'about:blank',browserContextId:ctx})).result.targetId,sid=(await send('Target.attachToTarget',{targetId:t,flatten:true})).result.sessionId;
  const c=async(m,a)=>{const r=await send(m,a,sid);if(r.error)throw Error(m+JSON.stringify(r.error));return r.result},errs=[];
  H[sid]=async m=>{if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description?.slice(0,300));
    if(m.method!=='Fetch.requestPaused')return;const{requestId,request:R}=m.params,u=new URL(R.url);if(u.hostname==='127.0.0.1')return c('Fetch.continueRequest',{requestId});
    const hd=[{name:'Access-Control-Allow-Origin',value:'*'},{name:'Access-Control-Allow-Headers',value:'*'},{name:'Access-Control-Allow-Methods',value:'*'},{name:'Access-Control-Expose-Headers',value:'ETag'},{name:'ETag',value:'x'}],
      out=(b,ty='application/json')=>c('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[...hd,{name:'Content-Type',value:ty}],body:Buffer.from(typeof b==='string'?b:JSON.stringify(b)).toString('base64')});
    if(R.method==='OPTIONS')return out('');
    if(u.hostname==='script.google.com'){
      if(R.method==='POST'){const b=JSON.parse(R.postData);M.posts.push(b);const i=all.findIndex(f=>f.id===b.id),f=all.splice(i,1)[0];return out({ok:true,record:b.mode==='archive'?(all.push({...f,id:'r'+f.id,mimeType:'application/vnd.noteeverything.arknights-log-record',properties:{arknightsOriginal:f.id}}),all.at(-1)):null})}
      if(u.searchParams.get('action')==='quota')return out({ok:true,storageQuota:{limit:15e9,usage:5e9}});
      M.lists++;const L=[...all].sort((a,b)=>a.name<b.name?1:-1),s=+(u.searchParams.get('pageToken')||0);return out({ok:true,files:L.slice(s,s+50),nextPageToken:L.length>s+50?String(s+50):''})}
    if(u.hostname.includes('googleusercontent')){const e=/id\d+/.exec(u.pathname)[0],f=all.find(x=>x.id===e),tall=f&&/STOPPED/.test(f.name),hh=tall?955:787;return out(`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${hh}"><rect width="1400" height="${hh}" fill="#1d2b3f"/><g fill="#36567d">${[0,1,2,3,4].map(i=>`<rect x="${40+i*270}" y="120" width="240" height="${hh-170}" rx="12"/>`).join('')}</g><text x="40" y="80" fill="#fff" font-size="48" font-family="sans-serif">${f?.name.slice(5,20)}</text></svg>`,'image/svg+xml')}
    if(u.hostname.includes('firebasedatabase')){if(u.pathname.includes(CH+'-status'))return out(M.status);if(u.pathname.includes(CH+'-errors'))return out(M.errors);if(u.pathname.includes('tasker-'+CH+'.json')){if(R.method==='PUT'){M.mail=JSON.parse(R.postData);M.puts.push(M.mail)}return out(M.mail)}return out(null)}
    if(u.hostname==='ntfy.sh')return out({});
    return c('Fetch.failRequest',{requestId,errorReason:'Failed'})};
  await c('Page.enable');await c('Runtime.enable');await c('Fetch.enable',{patterns:[{urlPattern:'*'}]});await c('Emulation.setDeviceMetricsOverride',{width:W,height:Ht,deviceScaleFactor:mobile?2:1,mobile});if(mobile)await c('Emulation.setTouchEmulationEnabled',{enabled:true});
  await c('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{if(location.protocol==='about:')return;const O=Date,sh=()=>+(localStorage.getItem('qc_shift')||0);Date=class extends O{constructor(...a){a.length?super(...a):super(O.now()+sh())}static now(){return O.now()+sh()}};
    if(!localStorage.getItem('qc')){localStorage.setItem('qc',1);localStorage.setItem('ghichu_skin','${skin}');localStorage.setItem('ne_my1','1');localStorage.setItem('drivePhotosBridgeUrl','https://script.google.com/macros/s/abc/exec');localStorage.setItem('drivePhotosBridgeToken','t');localStorage.setItem('noteeverything_tasker_pair','${PAIR}')}})()`});
  const ev=async x=>{const r=await c('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(x.slice(0,160)+' => '+r.exceptionDetails.exception?.description);return r.result.value};
  const P={errs,c,ev,fr:x=>ev(`(()=>{const F=document.getElementById('dvFrame').contentWindow,d=F.document,$=s=>d.querySelector(s);return(${x})})()`),
    go:async(u,t=1800)=>{await c('Page.navigate',{url:BASE+u});await w(t)},clock:t=>ev(`localStorage.setItem('qc_shift',${t}-performance.timeOrigin-performance.now())`),shot:async f=>{await w(350);writeFileSync(`${S}/log-${f}.png`,Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'))}};
  P.tap=s=>P.fr(`(()=>{const e=$(${JSON.stringify(s)});if(!e)throw Error('thieu '+${JSON.stringify(s)});e.click()})()`);
  P.cell=(o,h)=>P.fr(`$('.c[data-t="${at(o,h,0)}"]')?.textContent`);P.sf=(o=0)=>P.fr(`${JSON.stringify([0,5,8,13,16,21].map(h=>at(o,h,0)))}.map(t=>$('.c[data-t="'+t+'"]').className.replace(/^c( e)? /,'').replace(' ','+')).join(' ')`);P.mode=()=>P.fr(`$('.pg').className`);
  P.at=async(t,wait=5600)=>{await P.clock(t);await w(wait)};
  return P}
const st=(slot,a,step,state,u=a)=>({slot,step,state,startedAt:a,updatedAt:u,finishedAt:0});
const RING=`[...document.querySelectorAll('#a9Ring circle')].map(c=>c.getAttribute('stroke').slice(9,-1)).join(' ')`;

let MP;
async function wait(){
  const P=MP=await page(390,844,'studio');await P.go('index.html',500);await P.clock(at(0,12,30));await P.go('index.html',3000);
  ok('vong canh nut cai dat, dung mau',await P.ev(RING)==='ok ok ok pend pend pend',await P.ev(RING));
  ok('vong khong de logo / cai dat',await P.ev(`(()=>{const a=document.getElementById('a9Ring').getBoundingClientRect(),s=document.getElementById('setBtn').getBoundingClientRect(),l=document.getElementById('logo').getBoundingClientRect();return a.right<=s.left+1&&a.left>l.right&&Math.abs(a.top-s.top)<2})()`));await P.shot('1-ghichu');
  await P.ev(`scrollTo(0,600)`);await w(400);await P.shot('1b-cuon');await P.ev(`scrollTo(0,0)`);
  await P.ev(`document.getElementById('a9Ring').click()`);await w(2500);
  ok('mo san 3 cot',await P.mode()==='pg n3');ok('o ca ke ghi con bao lau',/^13:?0?0?hcòn (30|29) phút$/.test(await P.cell(0,13)),await P.cell(0,13));ok('6 o ca',await P.sf()==='ok ok ok pend pend pend',await P.sf());ok('it nhat 24 ca tren man 390x844',await P.fr(`[...d.querySelectorAll('.c')].filter(e=>e.getBoundingClientRect().bottom<=F.innerHeight).length`)>=24);await P.shot('2-mo');
  await P.at(at(0,13,6));ok('toi gio, chua co anh',await P.cell(0,13)==='13hĐang chờ ảnh, đã 6 phút',await P.cell(0,13));ok('o ca xanh duong nhay',await P.sf()==='ok ok ok run pend pend'&&await P.fr(`F.getComputedStyle($('.c.run'),'::after').animationName==='a9bl'`));await P.shot('3-cho');
  await P.fr(`(F._im=$('.pg img'),0)`);
  M.status=st('5h',at(0,12,59),'Đang chạy Arknights','running',at(0,13,6));await w(5600);ok('ca theo lich ghi dung buoc',await P.cell(0,13)==='13hĐang chạy Arknights, đã 7 phút',await P.cell(0,13));ok('anh khac khong bi ve lai',await P.fr(`F._im===$('.pg img')&&F._im.isConnected`));await P.shot('4-buoc');
  await P.at(at(0,13,31),7000);ok('qua 30 phut',await P.sf()==='ok ok ok miss pend pend'&&/^13hKhông nhận được ảnhChạy lại ca$/.test(await P.cell(0,13)),await P.cell(0,13));await P.shot('5-qua');
  await P.tap('.c.miss');await w(400);ok('chay lai ca chon san Non-swap, ghi ly do',await P.fr(`$('.run4 [aria-pressed=true]').textContent`)==='Non-swap'&&/Điện thoại vẫn báo: Đang chạy Arknights/.test(await P.fr(`$('.a9s .sh').textContent`)));await P.shot('6-chay');
  await P.tap('[data-a=go]');await w(1500);ok('gui lenh dung task',M.puts.at(-1)?.slot==='5h');ok('buoc: cho nhan',/^13hĐã gửi lệnh, chờ điện thoại nhận/.test(await P.cell(0,13)),await P.cell(0,13));
  M.mail=null;await w(3200);ok('buoc: da nhan',/Điện thoại đã nhận lệnh/.test(await P.cell(0,13)),await P.cell(0,13));
  M.status=st('5h',at(0,13,31)+3e4,'Đang ghép & gửi ảnh','running');await w(5600);ok('buoc: ghep gui anh',/^13hĐang ghép & gửi ảnh/.test(await P.cell(0,13)),await P.cell(0,13));
  all.push(mk(0,13,34));M.status=st('5h',at(0,13,31)+3e4,'Đang chạy FGO','running',at(0,13,35));await P.at(at(0,13,36));await P.tap('[data-a="sheet:more"]');await P.shot('7-menu');await P.tap('[data-a=reload]');await w(1500);
  ok('co anh thi thay vao o',await P.sf()==='ok ok ok ok pend pend'&&/^16hcòn/.test(await P.cell(0,16)),await P.cell(0,16));
  all.push(mk(0,10,41));M.status=st('8h',at(0,13,40),'Đang chạy Arknights','running');await P.at(at(0,13,42));await P.tap('[data-a="sheet:more"]');await P.tap('[data-a=reload]');await w(1500);ok('anh chup ngoai khung gio van hien',await P.fr(`d.querySelectorAll('.c[data-t]').length%6`)===1);
  const LN=`(()=>{const n=$('.now');return n.hidden?'':n.textContent})()`,fit=`[...d.querySelectorAll('.fl .dn,.fl .do span')].every(e=>e.scrollWidth<=e.clientWidth)`;
  M.status=st('8h',at(0,13,40),'Đang chạy FGO','running',at(0,13,42));await P.at(at(0,13,48));ok('dong ca: da va dang lam gi',await P.fr(LN)==='Arknights, ảnhĐang chạy FGO, 6 phút'&&await P.fr(fit),await P.fr(LN));await P.shot('12-dong');
  M.status=st('8h',at(0,13,40),'Xong FGO, đang dọn máy','running',at(0,13,48));await w(5600);ok('dong ca: don may',/^Arknights, ảnh, FGOĐang dọn máy/.test(await P.fr(LN))&&await P.fr(fit),await P.fr(LN));
  M.status=st('8h',at(0,13,40),'Hoàn thành','done',at(0,13,49));await w(5600);ok('xong ca thi tat dong',await P.fr(LN)==='',await P.fr(LN));
  ok('khong loi JS (cho anh)',!P.errs.length,P.errs.join());
}
async function browse(){
  all.push(mk(0,13,4));const P=MP=await page(390,844,'studio');await P.go('index.html',500);await P.clock(at(0,13,40));await P.go('index.html',3000);await P.ev(`document.getElementById('a9Ring').click()`);await w(2500);
  ok('hom qua: 1 canh bao, 1 thieu anh',await P.sf(-1)==='bad ok ok ok miss ok',await P.sf(-1));
  const Z=async(x,m,n)=>{await P.tap(`[data-a="z:${x}"]`);await w(600);ok('doi co -> '+m,await P.mode()==='pg '+m&&await P.fr(`d.documentElement.scrollWidth<=F.innerWidth`),await P.mode());await P.shot(n)};
  await Z(-1,'n4','8-tuan');ok('ca tuan vua 1 man',await P.fr(`[...d.querySelectorAll('.c')].slice(0,42).every(e=>e.getBoundingClientRect().bottom<=F.innerHeight)`));ok('4 cot: anh khong xoay, co ghi ngay',await P.fr(`F.getComputedStyle($('.pg .c img')).transform==='none'&&[...d.querySelectorAll('.c[data-d]')].slice(0,3).map(e=>e.dataset.d)[0]==='Nay'`));ok('het nac thu nho',await P.fr(`$('[data-a="z:-1"]').disabled`));
  await Z(1,'n3','8b-3');await Z(1,'n2','8c-2');await P.fr(`(F.scrollTo(0,900),0)`);await w(300);const mid=()=>P.fr(`d.elementFromPoint(100,422)?.closest('.c')?.dataset.t`),m0=await mid();await Z(1,'n1','8d-1');ok('doi co giu dung ca dang xem',Math.abs(m0-await mid())<=864e5/2,m0+' '+await mid());
  const pinch=(a,b)=>P.fr(`(()=>{const e=$('.pg'),T=(i,y)=>new F.Touch({identifier:i,target:e,clientX:200,clientY:y}),f=(n,g)=>e.dispatchEvent(new F.TouchEvent(n,{bubbles:true,cancelable:true,touches:g?[T(1,400-g/2),T(2,400+g/2)]:[],changedTouches:[T(1,400)]}));f('touchstart',${a});f('touchmove',${b});f('touchend',0)})()`);
  await pinch(200,140);await w(300);const a1=await P.mode();await pinch(200,140);await w(300);const a2=await P.mode();await pinch(200,280);await w(300);ok('chum hai ngon doi co',[a1,a2,await P.mode()].join()==='pg n2,pg n3,pg n2',[a1,a2].join());
  const c0=await P.fr(`d.querySelectorAll('.c').length`);await P.tap('[data-a=older]');await w(1500);ok('xem anh cu hon',await P.fr(`d.querySelectorAll('.c').length`)>c0+30);await P.tap('[data-a=older]').catch(()=>{});await w(600);
await P.ev(`document.getElementById('dvX').click()`);await w(500);await P.ev(`document.getElementById('a9Ring').click()`);await w(900);ok('mo lai ve 3 cot, hom nay',await P.mode()==='pg n3'&&await P.fr(`F.scrollY===0&&/^Hôm nay/.test($('.dh').textContent)`));
  await P.fr(`($('.c[data-t="${at(-1,0,0)}"]').click(),0)`);await w(1200);ok('anh lon co chu bao loi',/Có cảnh báo.*SHAMARE morale 59%.*Weedy/.test(await P.fr(`$('#a9cp').textContent`)),await P.fr(`$('#a9cp').textContent`));await P.shot('9a-loi');
  const tp=async y=>{await P.fr(`(()=>{const o=$('#original');for(const n of['pointerdown','pointerup'])o.dispatchEvent(new F.PointerEvent(n,{pointerId:1,clientX:195,clientY:${y},bubbles:true}))})()`)};await tp(600);await w(1000);const n1=await P.fr(`$('#a9cp').textContent`);await tp(200);await w(1000);ok('cham nua duoi / tren de sang ca',/^05:/.test(n1)&&/^00:/.test(await P.fr(`$('#a9cp').textContent`)),n1);await tp(300);await tp(300);await w(500);ok('cham dup van phong to',await P.fr(`$('#viewer').classList.contains('zm')`)&&/^00:/.test(await P.fr(`$('#a9cp').textContent`)));await P.tap('#a9x');await w(300);await P.fr(`($('.c[data-t="${at(0,13,0)}"]').click(),0)`);await w(1200);ok('anh giu chieu goc, vua khung',await P.fr(`(()=>{const r=$('#original').getBoundingClientRect();return r.width>r.height&&r.width>=388&&r.width<=391&&Math.abs(r.left+r.right-390)<3&&Math.abs(r.top+r.bottom-844)<3})()`));await P.shot('9-anh');
  await P.tap('#a9rm');await w(500);await P.shot('10-xoa');ok('xoa anh: 3 kieu',await P.fr(`d.querySelectorAll('[data-rm]').length`)===4);await P.tap('[data-rm=archive]');await w(900);ok('xoa giu thong tin',M.posts.at(-1)?.mode==='archive'&&/Đã xóa ảnh/.test(await P.cell(0,13)));
  await P.tap('[data-a="sheet:more"]');await w(200);await P.tap('[data-a="sheet:week"]');await w(400);await P.shot('11-tuan');
  await P.ev(`history.back()`);await w(500);ok('Back dong bang truoc',await P.fr(`!$('.a9s .sh')`)&&await P.ev(`document.getElementById('dvPanel').classList.contains('open')`));await P.ev(`history.back()`);await w(600);ok('Back lan nua dong log',!await P.ev(`document.getElementById('dvPanel').classList.contains('open')`));
  ok('vong ngoai cap nhat theo',await P.ev(RING)==='ok ok ok ok pend pend',await P.ev(RING));
  ok('khong con muc Drive cu',!await P.ev(`document.querySelector('.my-pop [data-myd]')`));ok('khong loi JS',!P.errs.length,P.errs.join());
}
async function small(){
  const P=await page(360,640,'phodem');await P.go('index.html',500);await P.clock(at(0,8,30));
  await P.ev(`localStorage.removeItem('noteeverything_tasker_pair')`);await P.go('index.html',3000);await P.shot('n1');await P.ev(`scrollTo(0,600)`);await w(300);await P.shot('n1b');
  await P.ev(`document.getElementById('a9Ring').click()`);await w(2500);await P.shot('n2');ok('nen toi',await P.fr(`d.documentElement.classList.contains('a9d')`));
  await P.tap('[data-a="sheet:run"]');await w(400);ok('chua ghep thi hien o nhap ma',await P.fr(`$('.a9s #tasker-pair').offsetHeight>0&&!$('.run4')`));await P.shot('n3');
  await P.fr(`($('#tasker-key').value='${PAIR}',$('#tasker-pair').requestSubmit(),0)`);await w(500);ok('ghep xong hien 4 ca',await P.fr(`d.querySelectorAll('.run4 button').length`)===4);await P.tap('.dim');
  await P.tap('[data-a="sheet:more"]');await P.tap('[data-a=cfg]');await w(300);ok('mo phan ket noi',await P.fr(`$('#cfgp').offsetHeight>0`));await P.shot('n4');await P.tap('[data-a="sheet:more"]');await P.tap('[data-a=cfg]');
  ok('khong tran ngang',await P.fr(`d.documentElement.scrollWidth<=F.innerWidth`));ok('khong loi JS (nho)',!P.errs.length,P.errs.join());
}
async function err(){
  const P=await page(390,844,'studio');await P.go('index.html',500);await P.clock(at(0,8,30));M.errors={a:{at:at(0,8,20),slot:'8h',stage:'Arknights',detail:'Kẹt ở màn đăng nhập'},b:{at:at(0,7,0),slot:'5h',stage:'FGO',detail:'Không mở được game'}};
  await P.go('index.html',3000);ok('vong co cham bao loi A9',await P.ev(`document.getElementById('a9Ring').classList.contains('err')`));await P.shot('e1');await P.ev(`document.getElementById('a9Ring').click()`);await w(2500);ok('bao loi A9 hien trong log',/A9 báo lỗi \(2\)/.test(await P.fr(`$('#a9-errors').textContent`)));await P.tap('#a9-errors h2');await P.shot('e2');ok('khong loi JS (bao loi)',!P.errs.length,P.errs.join());
}
async function pc(){
  const P=await page(1440,900,'studio',false);await P.go('index.html',500);await P.clock(at(0,12,30));await P.go('index.html',2500);ok('may tinh: khong co vong',await P.ev(`document.getElementById('a9Ring').getBoundingClientRect().width===0`));
  await P.ev(`document.getElementById('dvBtn').click()`);await w(2500);ok('may tinh: log cu giu nguyen',await P.fr(`!d.getElementById('a9')&&d.querySelectorAll('#feed .row').length>5&&!d.documentElement.classList.contains('a9p')`));await P.shot('pc');ok('khong loi JS (may tinh)',!P.errs.length,P.errs.join());
}
try{await({a:wait,b:browse,c:async()=>{await Promise.all([small(),pc()]);await err()}})[process.argv[2]]()}catch(e){bad++;console.log('LOI ',e.message,MP?.errs)}
await send('Browser.close');p.kill();srv.close();console.log(bad?'CO LOI '+bad:'DAT');process.exit(bad?1:0);
