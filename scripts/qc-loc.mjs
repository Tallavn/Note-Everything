/* QC nhãn vị trí quán: bản đồ + Worker + Firebase giả lập, chặn mạng thật. Bảo đảm không thẻ nào chỉ hiện "HN". Ảnh ở _tmp/loc-*.png, xem xong thì xóa. */
import{spawn}from'node:child_process';import http from'node:http';import{readFileSync,writeFileSync,existsSync,mkdirSync}from'node:fs';
/* Không tham số: chạy song song ba phần độc lập: "nhan" (nhãn địa chỉ), "tim" (tìm, đổi quán), "link" (sang Google Maps rồi quay lại) */
const PART=process.argv[2];
if(!PART){const rs=await Promise.all(['nhan','tim','link'].map(a=>new Promise(r=>spawn(process.execPath,[process.argv[1],a],{stdio:'inherit'}).on('close',r))));process.exit(rs.some(Boolean)?1:0)}
const w=t=>new Promise(r=>setTimeout(r,t)),REPO=process.cwd().replace(/\\/g,'/')+'/',S=REPO+'_tmp';mkdirSync(S,{recursive:true});
const TY={html:'text/html; charset=utf-8',js:'application/javascript',png:'image/png',svg:'image/svg+xml',webmanifest:'application/json'};
const srv=http.createServer((q,r)=>{const p=new URL(q.url,'http://x').pathname.slice(1)||'index.html',f=REPO+'www/'+p;if(!existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[f.split('.').pop()]||'text/plain','Cache-Control':'no-store'});r.end(readFileSync(f))});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U='http://127.0.0.1:'+srv.address().port+'/index.html';
const CHROME=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p));
const p=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+S+'/profloc-'+PART+Date.now(),'about:blank']);
const wsu=await new Promise(r=>{let b='';p.stderr.on('data',d=>{b+=d;const m=/ws:\/\/\S+/.exec(b);if(m)r(m[0])})});
const ws=new WebSocket(wsu);await new Promise(r=>ws.onopen=r);let n=0;const q={},H={};ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)q[m.id](m);else H[m.sessionId]?.(m)};
const send=(method,params={},sessionId)=>new Promise(r=>{q[++n]=r;ws.send(JSON.stringify({id:n,method,params,sessionId}))});
let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'DAT ':'LOI ',t,v?'':x)};
const T=Date.now()-5e8,pl='https://www.google.com/maps/place/',N=(i,text,o={})=>({id:T+i,ts:T+i,upd:T+i,text,cat:'food',...o});
const L=[
 N(1,'Quán có tọa độ',{link:'https://maps.google.com/?q=21.0667,105.819'}),
 N(2,'Quán từng tra hỏng',{link:'https://maps.google.com/?q=21.01,105.82'}),
 N(3,'Quán Nominatim chết',{link:'https://maps.google.com/?q=21.02,105.83'}),
 N(4,'Link chỉ có tên',{link:pl+'B%C3%BAn+%E1%BB%91c+C%C3%B4+Th%C3%AAm/'}),
 N(5,'Bún chả Hương Liên'),
 N(6,'Quán lạ hoắc'),
 N(7,'Địa chỉ trơ',{addr:'HN',link:'https://maps.google.com/?q=21.0667,105.819'}),
 N(8,'Địa chỉ trơ hai',{addr:'Hà Nội, Việt Nam'}),
 N(9,'Khu vực trơ',{area:'Hà Nội'}),
 N(10,'Link rút gọn hỏng',{link:'https://maps.app.goo.gl/hong'}),
 N(11,'Link rút gọn tốt',{link:'https://maps.app.goo.gl/tot'}),
 N(12,'Quán đủ sẵn',{area:'Đống Đa',street:'Lò Đúc',streetSrc:'c',geoC:'21.03,105.84',areaGeo:1,link:'https://maps.google.com/?q=21.03,105.84'}),
 N(13,'Link thành phố',{link:pl+'Qu%C3%A1n+X,+H%C3%A0+N%E1%BB%99i,+Vi%E1%BB%87t+Nam/'}),
 N(14,'Phở 12 ngõ Huyện'),N(15,'Quán gõ tay',{addr:'5 Vũ Miên, Tây Hồ, HN'})];
const db={ghichu:{loctest:Object.fromEntries(L.map(x=>[x.id,x]))}},hits={};let nomDown=0;
const ctx=(await send('Target.createBrowserContext')).result.browserContextId,t=(await send('Target.createTarget',{url:'about:blank',browserContextId:ctx})).result.targetId,sid=(await send('Target.attachToTarget',{targetId:t,flatten:true})).result.sessionId,errs=[];
const c=async(m,a)=>{const r=await send(m,a,sid);return r.result};
const feat=(name,street,district)=>({properties:{osm_key:'amenity',type:'house',name,street,district,city:'Hà Nội',countrycode:'VN'},geometry:{coordinates:[105.8518+street.length/1e4,21.036]}});
H[sid]=m=>{if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description?.slice(0,300));if(m.method!=='Fetch.requestPaused')return;
 const{requestId,request:R}=m.params,u=new URL(R.url);if(u.hostname==='127.0.0.1')return c('Fetch.continueRequest',{requestId});
 const out=(b,code=200)=>c('Fetch.fulfillRequest',{requestId,responseCode:code,responseHeaders:[['Access-Control-Allow-Origin','*'],['Access-Control-Allow-Headers','*'],['Access-Control-Allow-Methods','*'],['Content-Type','application/json']].map(([name,value])=>({name,value})),body:Buffer.from(JSON.stringify(b)).toString('base64')});
 if(R.method==='OPTIONS')return out(null);hits[u.hostname]=(hits[u.hostname]||0)+1;
 if(u.hostname.includes('firebasedatabase')){const k=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean);if(R.method==='GET')return out(k.reduce((o,x)=>o?.[x],db)??null);const b=JSON.parse(R.postData);if(R.method==='PATCH'){let o=db;k.forEach(x=>o=o[x]??={});Object.assign(o,b)}else{let o=db;k.slice(0,-1).forEach(x=>o=o[x]??={});o[k.at(-1)]=b}return out(b)}
 if(u.hostname.includes('nominatim')){const la=u.searchParams.get('lat');if(la==='21.02'||nomDown)return out({},503);return out({address:{road:'Phố Vũ Miên',suburb:la==='21.01'?'Phường Đống Đa':'Phường Tây Hồ',city:'Hà Nội'}})}
 if(u.hostname.includes('photon')){if(u.pathname.includes('reverse'))return out({features:[feat('X','Phố Chùa Láng','Láng')]});const s=u.searchParams.get('q');
  if(/ốc/.test(s))return out({features:[feat('Bún Ốc Cô Thêm','Hàng Chai','Ba Đình'),feat('Bún ốc cô Béo','Hàng Than','Ba Đình')]});
  if(/Hương Liên/.test(s))return out({features:[feat('Bún chả Hương Liên','Lê Văn Hưu','Hai Bà Trưng'),feat('Cửa hàng Bún Chả Hương Liên','Hàng Buồm','Hoàn Kiếm')]});if(/cong/i.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')))return out({features:[feat('Cộng Cà Phê','Phố Nhà Thờ','Hoàn Kiếm'),feat('Cộng Cà Phê','Phố Hàng Điếu','Hoàn Kiếm')]});return out({features:[]})}
 if(u.hostname.includes('maplink'))return u.searchParams.get('u')?.endsWith('app')?out({url:'https://www.google.com/maps?q=Ph%E1%BB%9F+Th%C3%ACn,+13+P.+L%C3%B2+%C4%90%C3%BAc,+Hai+B%C3%A0+Tr%C6%B0ng,+H%C3%A0+N%E1%BB%99i&ftid=0x1:0x2'}):u.searchParams.get('u')?.endsWith('tot')?out({url:pl+'Quan+Tot/@21.0,105.8,17z/data=!3d21.0667!4d105.819'}):out({error:'x'});
 return c('Fetch.failRequest',{requestId,errorReason:'Failed'})};
const ev=async x=>{const r=await c('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(x.slice(0,120)+' => '+r.exceptionDetails.exception?.description);return r.result.value};
await c('Page.enable');await c('Runtime.enable');await c('Fetch.enable',{patterns:[{urlPattern:'*'}]});await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await c('Page.navigate',{url:U});await w(900);
/* sổ "đã thử" kiểu cũ (số 1): trước đây quán này bị bỏ vĩnh viễn */
await ev(`localStorage.setItem('ghichu_code','loctest');localStorage.setItem('geotried2',JSON.stringify({'${T+2}:c':1}))`);await c('Page.navigate',{url:U});await w(1200);
const lab=()=>ev(`Object.fromEntries([...document.querySelectorAll('#list .note')].map(e=>[+e.dataset.id-${T},[...e.querySelectorAll('.pin')].map(p=>p.textContent.trim()).join(' | ')]))`);
const bare=o=>Object.entries(o).filter(([,v])=>v.split(' | ').some(s=>/^(HN|HCM|Hà Nội|Hà Nội, HN)$/.test(s)));
let a=await lab();ok('vừa mở: đủ 15 thẻ, không thẻ nào trơ "HN"',Object.keys(a).length===15&&!bare(a).length,JSON.stringify(a));
const has=(i,s,t)=>ok(t,a[i]===s,a[i]);
if(PART==='nhan'){for(let i=0;i<45;i++){await w(1000);a=await lab();if(!Object.values(a).some(v=>/Đang tìm/.test(v)))break}
console.log(JSON.stringify(a,null,1));
ok('tra xong: không thẻ nào trơ "HN"',!bare(a).length,JSON.stringify(bare(a)));

has(1,'Vũ Miên, Tây Hồ, HN','có tọa độ: đủ đường, khu vực');has(2,'Vũ Miên, Đống Đa, HN','từng hỏng trước đây: được tra lại');has(3,'Chùa Láng, Láng, HN','nguồn chính chết: dùng nguồn dự phòng');
has(4,'Hàng Chai, Ba Đình, HN','link chỉ có tên: tìm đúng tên trùng khít');has(5,'Bản đồ | Thêm địa chỉ','quán nhiều cơ sở: không đoán');has(6,'Bản đồ | Thêm địa chỉ','không tìm được: mời thêm địa chỉ');
has(7,'Vũ Miên, Tây Hồ, HN','địa chỉ lưu "HN": thay bằng địa chỉ đủ');for(const i of[8,9,10])has(i,'Bản đồ | Thêm địa chỉ','trơ thành phố '+i);has(11,'Vũ Miên, Tây Hồ, HN','link rút gọn');has(12,'Lò Đúc, Đống Đa, HN','thẻ đủ sẵn giữ nguyên');has(15,'5 Vũ Miên, Tây Hồ, HN','địa chỉ gõ tay giữ nguyên');
await c('Page.captureScreenshot',{format:'png'}).then(r=>writeFileSync(S+'/loc-1.png',Buffer.from(r.data,'base64')));
await ev(`document.querySelector('.note[data-id="${T+6}"]').scrollIntoView({block:'center'})`);await w(300);await c('Page.captureScreenshot',{format:'png'}).then(r=>writeFileSync(S+'/loc-2.png',Buffer.from(r.data,'base64')));
/* bấm Thêm địa chỉ, gõ "HN" bị nhắc, gõ đủ thì lưu */
const type=v=>ev(`(t=>{t.value=${JSON.stringify(v)};t.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('[data-elink]'))`);
await ev(`document.querySelector('[data-addloc="${T+6}"]').click()`);await w(500);ok('bấm Thêm địa chỉ: mở khung sửa, trỏ sẵn ô địa chỉ',await ev(`document.activeElement?.dataset.elink==='1'`));
await c('Page.captureScreenshot',{format:'png'}).then(r=>writeFileSync(S+'/loc-3.png',Buffer.from(r.data,'base64')));
await type('HN');await ev(`document.querySelector('[data-esave]').click()`);await w(500);ok('gõ mỗi "HN": không cho lưu',await ev(`!!document.querySelector('[data-elink]')&&/tên đường hoặc quận/.test(document.body.textContent)`));
await type('12 Hàng Bông, Hoàn Kiếm, HN');await ev(`document.querySelector('[data-esave]').click()`);await w(900);a=await lab();has(6,'12 Hàng Bông, Hoàn Kiếm, HN','gõ đủ: hiện đúng');
const map=()=>(hits['nominatim.openstreetmap.org']||0)+(hits['photon.komoot.io']||0),h0=map();await w(4000);ok('không gọi bản đồ dồn dập khi chưa tới hẹn',map()===h0,h0+' -> '+map());
}else if(PART==='link'){
/* ===== Bấm link sang Google Maps rồi quay lại: không được mất chữ, mất link ===== */
await c('Page.addScriptToEvaluateOnNewDocument',{source:`window.__clip=sessionStorage.getItem('__clip')||'';Object.defineProperty(navigator,'clipboard',{value:{readText:()=>Promise.resolve(window.__clip)}});navigator.permissions.query=()=>Promise.resolve({state:'granted'});window.open=()=>null;document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[target=_blank]');if(a)e.preventDefault()});
Object.defineProperty(document,'hidden',{get:()=>!!window.__hid});Object.defineProperty(document,'visibilityState',{get:()=>window.__hid?'hidden':'visible'});`});
await send('Browser.grantPermissions',{permissions:['geolocation'],browserContextId:ctx});await c('Emulation.setGeolocationOverride',{latitude:21.0667,longitude:105.819,accuracy:12});
const go=async()=>{await c('Page.navigate',{url:U});await w(1500)},clip=s=>ev(`(window.__clip=${JSON.stringify(s)},sessionStorage.setItem('__clip',window.__clip),0)`),CK=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`),
 vis=h=>ev(`(window.__hid=${h},document.dispatchEvent(new Event('visibilitychange',{bubbles:true})),${h}||window.dispatchEvent(new Event('focus')),0)`),away=async()=>{await w(300);await vis(true);await w(200)},home=async()=>{await vis(false);await w(700)},
 put=(s,v)=>ev(`(t=>{t.value=${JSON.stringify(v)};t.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector(${JSON.stringify(s)}))`),lk=i=>ev(`notes.find(x=>x.id===${T}+${i}).link||''`),
 V=s=>ev(`document.querySelector(${JSON.stringify(s)})?.value`),shot=n=>c('Page.captureScreenshot',{format:'png'}).then(r=>writeFileSync(S+'/'+n+'.png',Buffer.from(r.data,'base64')));
const A='https://maps.app.goo.gl/quanKhac',B='https://www.google.com/maps?q=21.05,105.85';
await go();
/* khung nhập: link còn nguyên khi app vẫn sống, và cả khi máy tắt ngầm app */
await CK('#fab');await w(400);await CK('[data-incat=food]');await put('#in','Coffee Ven Hồ\n45k');await put('#in-note','ngồi tầng 2');await ev(`(inLink=${JSON.stringify(B)},inAddr='Vũ Miên, Tây Hồ, HN',renderInTags(),0)`);await clip(A);
await CK('[data-inopenmap]');await away();await home();ok('khung nhập: quay lại, link cũ trong bộ nhớ tạm không đè link',await ev('inLink')===B,await ev('inLink'));
await CK('[data-inopenmap]');await away();await go();await w(500);ok('khung nhập: app bị tắt ngầm, mở lại còn chữ + link',await V('#in')==='Coffee Ven Hồ\n45k'&&await V('#in-note')==='ngồi tầng 2'&&await ev('inLink')===B&&await ev('inCat')==='food'&&await ev(`!!document.querySelector('[data-inopenmap]')&&document.body.classList.contains('composing')`),JSON.stringify([await V('#in'),await ev('inLink')]));await shot('lk-1');
await CK('[data-inopenmap]');await away();await clip('https://www.google.com/maps/place/Coffee+Moi/@21.03,105.83,17z');await home();ok('khung nhập: chép link mới thì vẫn tự thay',/Coffee\+Moi/.test(await ev('inLink')),await ev('inLink'));
await CK('#add');await w(500);await go();ok('lưu rồi mở lại: ô nhập trống',await V('#in')===''&&await ev(`notes.filter(x=>/Coffee/.test(x.text)).length`)===1);
/* thẻ đã lưu */
await clip(A);const l1=await lk(1);await CK(`#list .note[data-id="${T+1}"] a[data-pend]`);await away();await home();ok('thẻ: link cũ trong bộ nhớ tạm không đè link đã lưu',await lk(1)===l1,await lk(1));
await clip((await lk(2)));await ev(`localStorage.removeItem('ne_clip')`);await ev(`navigator.permissions.query=()=>Promise.reject(1)`);await CK(`#list .note[data-id="${T+1}"] a[data-pend]`);await away();await home();ok('thẻ: link của quán khác không bị gắn nhầm',await lk(1)===l1,await lk(1));
await CK(`#list .note[data-id="${T+1}"] a[data-pend]`);await away();await clip('https://maps.app.goo.gl/moiChep');await home();ok('thẻ: chép link mới thì tự thay',await lk(1)==='https://maps.app.goo.gl/moiChep',await lk(1));
await ev(`document.querySelector('#toast [data-undo]')?.click()`);await w(300);ok('thẻ: Hoàn tác trả lại link cũ',await lk(1)===l1,await lk(1));
/* form Sửa */
await ev(`startEdit(${T+1})`);await w(600);await put('.edit [data-ef]','Quán đang sửa dở');await put('.edit [data-elink]',B);await away();await go();await w(500);ok('form Sửa: app bị tắt ngầm, mở lại còn nguyên chữ + link',await V('.edit [data-ef]')==='Quán đang sửa dở'&&await V('.edit [data-elink]')===B,JSON.stringify([await V('.edit [data-ef]'),await V('.edit [data-elink]')]));await shot('lk-2');
if(await ev(`!!document.querySelector('.edit')`)){await CK('[data-esave]');await w(600);}ok('form Sửa: lưu được',await lk(1)===B,await lk(1));await go();ok('sau khi lưu: không mở lại form',!await ev('editing'));
}else{
/* ===== Tìm quán: đứng chỗ khác, lấy GPS rồi đổi sang đúng quán ===== */
await send('Browser.grantPermissions',{permissions:['geolocation'],browserContextId:ctx});await c('Emulation.setGeolocationOverride',{latitude:21.0667,longitude:105.819,accuracy:12});
const V=s=>ev(`document.querySelector(${JSON.stringify(s)})?.value`),CK=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`),shot=n=>c('Page.captureScreenshot',{format:'png'}).then(r=>writeFileSync(S+'/'+n+'.png',Buffer.from(r.data,'base64')));
const put=(s,v)=>ev(`(t=>{t.value=${JSON.stringify(v)};t.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector(${JSON.stringify(s)}))`),until=async(x,n=40)=>{while(n--){if(await ev(x))return true;await w(150)}return false};
await CK('#fab');await w(500);await CK('.inrow [data-ingps]');ok('khung nhập: GPS điền tên theo chỗ đang đứng',await until(`document.querySelector('#in').value.trim()!==''`),await V('#in'));await w(300);await shot('qp-1');
const wrong=await V('#in');await CK('#inTags [data-qp]');await w(400);ok('Đổi quán: mở bảng, ô tìm trống, đã trỏ sẵn',await ev(`!document.querySelector('#qpSheet').hidden&&document.activeElement.id==='qpQ'`)&&await V('#qpQ')==='',await V('#qpQ'));
await put('#qpQ','cong ca phe');ok('gõ tên: ra 2 cơ sở',await until(`document.querySelectorAll('.qpr').length===2`));await shot('qp-2');
await CK('[data-qpi="1"]');await w(500);ok('chọn: tên cũ tự đổi',await V('#in')==='Cộng Cà Phê',wrong+' -> '+await V('#in'));ok('chọn: địa chỉ đổi',/Hàng Điếu, Hoàn Kiếm, HN/.test(await ev(`document.querySelector('#inTags').textContent`)));await shot('qp-3');
await CK('#add');await w(900);const top=()=>ev(`(e=>e.querySelector('.pin').textContent.trim()+' | '+e.textContent)([...document.querySelectorAll('#list .note')].find(e=>/Cộng Cà Phê/.test(e.textContent)))`);ok('lưu: thẻ đúng tên, đúng địa chỉ',/^Hàng Điếu, Hoàn Kiếm, HN \|/.test(await top()),await top());
const E=i=>ev(`startEdit(${T+i})`);
await E(1);await w(600);await put('[data-ef]','Quán có tọa độ 45k #quanan\nngon');await CK('.lkw [data-qp]');await w(300);ok('sửa: điền sẵn tên đang có, không kèm giá',await V('#qpQ')==='Quán có tọa độ',await V('#qpQ'));
await put('#qpQ','https://maps.app.goo.gl/app');ok('dán link rút gọn vào ô tìm: đọc ra tên quán',await until(`/Phở Thìn/.test(document.querySelector('.qpr')?.textContent||'')`),await ev(`document.querySelector('#qpL').textContent`));await shot('qp-4');await CK('.qpr');await w(500);
ok('sửa: đổi tên, giữ giá + tag + dòng dưới',await V('[data-ef]')==='Phở Thìn 45k #quanan\nngon',await V('[data-ef]'));await shot('qp-5');
await CK('[data-undo]');await w(300);ok('Hoàn tác: trả tên cũ, giữ vị trí mới',/^Quán có tọa độ/.test(await V('[data-ef]'))&&/ftid/.test(await V('[data-elink]')));
await CK('.lkw [data-qp]');await w(300);await put('#qpQ','cong ca phe');await until(`document.querySelectorAll('.qpr').length===2`);await CK('.qpr');await w(400);
await CK('.lkw [data-brgps]');await until(`!!document.querySelector('.brrow')`);await CK('.brrow [data-qp]');await w(300);await put('#qpQ','cong ca phe');await until(`document.querySelectorAll('.qpr').length===2`);await CK('[data-qpi="1"]');await w(400);
ok('chi nhánh sai chỗ: đổi được, không đụng tên quán',await V('[data-brl]')==='Hàng Điếu'&&/Hàng Điếu, Hoàn Kiếm/.test(await V('[data-brk]'))&&/^Cộng Cà Phê 45k/.test(await V('[data-ef]')),await V('[data-brl]')+'/'+await V('[data-brk]')+'/'+await V('[data-ef]'));await shot('qp-6');
await CK('[data-esave]');await w(1500);a=await lab();has(1,'Nhà Thờ, Hoàn Kiếm, HN','lưu sửa: địa chỉ mới');ok('đồng bộ: tên, chi nhánh đã lên kho',/^Cộng Cà Phê 45k/.test(db.ghichu.loctest[T+1].text)&&db.ghichu.loctest[T+1].br?.length===1,JSON.stringify(db.ghichu.loctest[T+1]));
await E(3);await w(500);await CK('.lkw [data-qp]');await w(300);await put('#qpQ','zzz khong co');ok('không thấy: chỉ cách tìm trên Google Maps',await until(`/Chưa thấy quán/.test(document.querySelector('#qpL').textContent)`));await shot('qp-7');
ok('bảng không tràn ngang',await ev(`document.documentElement.scrollWidth<=innerWidth`));await CK('[data-qpx]');await w(400);ok('đóng bảng: form Sửa còn nguyên',await ev(`!!document.querySelector('.edit')&&document.querySelector('#qpSheet').hidden`));await CK('[data-ecancel]');await w(500);
}
ok('không lỗi JS',!errs.length,errs.join());console.log(bad?'CO LOI '+bad:'DAT');await send('Browser.close');p.kill();process.exit(bad?1:0);
