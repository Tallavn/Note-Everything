/* Arknights log bản điện thoại (theo "Demo Arknights log 3"). Chỉ chạy khi cửa sổ chính <= 700px; máy tính giữ giao diện cũ trong drive-photos.html.
   Dùng lại toàn bộ phần đọc Drive, xóa ảnh, ghép Tasker, báo lỗi A9 của trang; file này chỉ thay phần hiển thị. */
(()=>{
let host=null;try{if(window.top!==window&&window.top.document)host=window.top}catch{}
if(!(host||window).matchMedia('(max-width:700px)').matches)return;
const D=document.documentElement,L=A9L,panel=byId('tasker-panel'),pairForm=byId('tasker-pair'),runStat=byId('tasker-status');
const hostPanel=host&&host.document.getElementById('dvPanel');

const css=document.createElement('style');css.textContent=`
.a9p{--bg:#fff;--sf:#fff;--line:#e3e3e7;--ln:#e3e3e7;--ink:#080a10;--mu:#525560;--ac:#365efb;--aci:#fff;--acs:#ebf1ff;--tag:#ebf1ff;--tagc:#3b60e8;--on:#515765;--bad:#d3183a;--ok:#16924a;--miss:#a86a00;--okb:#e4f4ea;--badb:#fde8ec;--missb:#fdf1d8;color-scheme:light;
--a9-ok:var(--ok);--a9-bad:var(--bad);--a9-miss:var(--miss);--a9-run:var(--ac);--a9-pend:#d3d6de}
.a9p.a9d{--bg:#141414;--sf:#1b1c1f;--line:#2f3036;--ln:#2f3036;--ink:#ececee;--mu:#a2a5ad;--ac:#7896ff;--aci:#10131c;--acs:#1d2333;--tag:#1d2333;--tagc:#8fa6ff;--on:#b5b9c4;--ok:#3ecb78;--bad:#ff6b7e;--miss:#fcc93a;--okb:#143022;--badb:#3a1a20;--missb:#352b12;color-scheme:dark;--a9-pend:#44464f}
.a9p,.a9p body{background:var(--bg);color:var(--ink);font:15px/1.45 Inter,"Be Vietnam Pro",system-ui,sans-serif;letter-spacing:-.012em}
.a9p body>.bar,.a9p #feed,.a9p #stability,.a9p #tasker-panel{display:none!important}
#a9 button,.a9s button,#viewer button,#remove-photo button{font:inherit;color:inherit;letter-spacing:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#a9 h2,.a9s h3,#a9 p,.a9s p{margin:0}
.a9p :is(button,input):focus-visible{outline:2px solid var(--ac);outline-offset:2px}
#a9{padding:0 20px calc(40px + env(safe-area-inset-bottom,0px));min-height:100dvh}
#a9 svg.i,.a9s svg.i,#viewer svg.i{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.lh{position:sticky;top:0;z-index:5;background:var(--bg);margin:0 -20px;padding:env(safe-area-inset-top,0px) 20px 10px}
.lh .hd{display:flex;align-items:center;height:70px;padding-top:12px;margin:0 -10px;gap:2px;font-size:inherit}
#a9 .ib{width:44px;height:44px;display:grid;place-items:center;color:var(--on);border-radius:12px;flex:none;background:none}
.lh h2{font-size:20px;font-weight:600;flex:1;line-height:1.2;min-width:0}.lh h2 small{display:block;font-size:14px;font-weight:400;color:var(--mu);line-height:1.3}
.wk{display:grid;grid-template-columns:repeat(7,1fr);margin:0 -6px 10px}
#a9 .wk button{display:grid;justify-items:center;gap:4px;padding:6px 0;border-radius:12px;font-size:13px;color:var(--mu)}#a9 .wk button[aria-pressed=true]{background:var(--tag);color:var(--tagc);font-weight:600}
.sf{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
#a9 .sf button{height:46px;border-radius:11px;display:flex;align-items:center;justify-content:center;gap:1px;font-weight:600;font-size:15px;font-variant-numeric:tabular-nums;background:var(--okb);color:var(--ok)}
#a9 .sf .bad{background:var(--badb);color:var(--bad)}#a9 .sf .miss{background:var(--missb);color:var(--miss)}
#a9 .sf :is(.pend,.none){background:none;box-shadow:inset 0 0 0 1px var(--line);color:var(--mu);font-weight:400}
#a9 .sf .run{background:var(--tag);color:var(--tagc);box-shadow:inset 0 0 0 1.5px var(--ac)}
#a9 .sf svg{width:13px;height:15px;margin-left:-3px;stroke-width:2.6}#a9 .sf button[aria-pressed=true]{outline:2px solid var(--ac);outline-offset:1px}
@keyframes a9bl{50%{opacity:.6}}.a9run,#a9 .sf .run,#a9 .now i{animation:a9bl 1.8s ease-in-out infinite}
#a9 .now{display:flex;align-items:center;gap:8px;min-height:44px;color:var(--mu);font-size:14.5px;padding-top:4px}
#a9 .now.on{color:var(--tagc);font-size:16px}#a9 .now b{font-weight:600;font-variant-numeric:tabular-nums}#a9 .now i{width:9px;height:9px;border-radius:50%;background:var(--ac);flex:none}
#a9 .now.bad{color:var(--bad)}#a9 .now span{min-width:0}
#a9 .lnk{color:var(--tagc);min-height:44px;margin:-11px 0 -11px auto;padding:0 0 0 12px;display:inline-flex;align-items:center;white-space:nowrap;flex:none}
.pg{margin:0 -20px;min-height:46vh;touch-action:pan-y;user-select:none;-webkit-user-select:none;overflow-x:clip}
.pg.r{animation:pr .24s cubic-bezier(.2,.8,.2,1)}.pg.l{animation:pl .24s cubic-bezier(.2,.8,.2,1)}@keyframes pr{from{transform:translateX(60%);opacity:.2}}@keyframes pl{from{transform:translateX(-60%);opacity:.2}}
.ca{padding-top:16px}.ct{display:flex;align-items:baseline;gap:10px;padding:0 20px 8px}.ct b{font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}
#a9 .img{display:block;width:100%;background:#0b0f17;line-height:0}#a9 .img img{display:block;width:100%;height:auto;min-height:0;aspect-ratio:auto 16/9;border-radius:0;background:none;cursor:zoom-in;-webkit-user-drag:none}
.er{margin:8px 0 0;padding:0 20px;list-style:none;color:var(--bad)}.er li{padding:3px 0 3px 18px;position:relative}.er li::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;position:absolute;left:2px;top:11px}.er .n{color:var(--mu)}
#a9 .nt{color:var(--mu);padding:0 20px;font-size:14.5px}
.ok{color:var(--ok)}.bad{color:var(--bad)}.miss{color:var(--miss)}
#a9 .old{display:block;margin:24px auto 0;padding:0 18px;height:44px;border-radius:12px;background:var(--tag);color:var(--tagc)}#a9 .old:disabled{opacity:.6}
#a9 [hidden]{display:none}#a9 .ft{margin-top:24px;color:var(--mu);font-size:13px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.a9p #cfgp{margin:0 0 12px;padding:0;max-width:none}.a9p #cfgp .box{background:var(--bg);border-radius:14px;border-color:var(--line)}
.a9p #cfgp input,.a9s input{width:100%;height:46px;border:1px solid var(--line);border-radius:12px;max-width:none;padding:0 13px;background:var(--bg);color:var(--ink);font-size:16px}
#a9 .go,.big{display:block;height:48px;border-radius:14px;background:var(--ac)!important;color:var(--aci)!important;font-weight:600!important;width:100%;text-align:center}
.big.sub{background:var(--tag)!important;color:var(--tagc)!important}.big.red{background:var(--badb)!important;color:var(--bad)!important}.big:disabled{opacity:.5}
.a9p #a9-errors{width:auto;max-width:none;margin:8px 0 4px;padding:0 14px;border:0;border-radius:14px;background:var(--badb)}
.a9p #a9-errors h2{margin:0;font-size:15px;font-weight:600;color:var(--bad);min-height:46px;display:flex;align-items:center;cursor:pointer}
.a9p #a9-errors h2::after{content:"";width:8px;height:8px;margin:-4px 4px 0 auto;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}.a9eo #a9-errors h2::after{transform:rotate(225deg);margin-top:4px}
#a9err:not(.a9eo) #a9-errors :is(ol,button){display:none}.a9p #a9-errors li{border-color:var(--line)}.a9p #a9-errors button{height:44px;margin:4px 0 12px;padding:0 16px;border-radius:12px;background:var(--bg);color:var(--ink)}
.a9s .dim{position:fixed;inset:0;background:#0007;z-index:20;width:100%;height:100%}
.a9s .sh{position:fixed;left:0;right:0;bottom:0;max-height:92%;overflow:auto;background:var(--bg);border-radius:22px 22px 0 0;padding:8px 20px calc(30px + env(safe-area-inset-bottom,0px));z-index:21;animation:sh .3s cubic-bezier(.2,.8,.2,1)}@keyframes sh{from{transform:translateY(100%)}}
.grab{width:38px;height:4px;border-radius:2px;background:var(--a9-pend);margin:4px auto 10px}.a9s h3{font-size:19px;font-weight:600}.a9s .de{color:var(--mu);margin-top:4px}
.mn button{display:flex!important;align-items:center;gap:14px;width:100%;min-height:54px;text-align:left}.mn button+button{border-top:1px solid var(--line)!important}
.run4{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:16px 0 10px}.a9s .run4 button{height:60px;border-radius:14px;border:1px solid var(--line);text-align:center;font-weight:600;font-size:17px}.a9s .run4 [aria-pressed=true]{border-color:var(--ac);background:var(--tag);color:var(--tagc)}
.wd{display:grid;grid-template-columns:62px 1fr 76px;gap:10px;align-items:center;padding:9px 0;font-size:14px}.wd span{text-align:right;color:var(--mu)}.bars{display:flex;gap:3px}.bars i{height:12px;flex:1;border-radius:3px;background:var(--a9-pend)}
.bars .ok{background:var(--ok)}.bars .bad{background:var(--bad)}.bars .miss{background:var(--miss)}.bars .run{background:var(--ac)}
.a9s #tasker-pair{display:block;margin:14px 0 0}.a9s #tasker-pair[hidden]{display:none}.a9s #tasker-pair label{display:block;margin-bottom:6px}.a9s #tasker-key{max-width:none!important}.a9s #tasker-pair button{margin-top:12px;height:48px;width:100%;border-radius:14px;background:var(--ac);color:var(--aci);font-weight:600}
.a9s #tasker-status{margin-top:12px;color:var(--mu);min-height:22px}
.a9t{position:fixed;left:50%;bottom:calc(40px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#1b1e26;color:#fff;border-radius:12px;padding:11px 16px;z-index:60;font-size:14.5px;width:max-content;max-width:calc(100% - 40px)}
.a9p #viewer{background:#0b0f17}.a9p #original{margin:0;max-width:none;max-height:none;flex:none}
#viewer .zx{position:absolute;right:16px;top:calc(20px + env(safe-area-inset-top,0px));width:46px;height:46px;border-radius:50%;background:#000b;color:#fff;display:grid;place-items:center}#viewer .zb{top:auto;bottom:calc(22px + env(safe-area-inset-bottom,0px))}
.a9p #remove-photo{width:100%;max-width:none;margin:auto 0 0;border:0;border-radius:22px 22px 0 0;background:var(--bg);padding:8px 20px calc(30px + env(safe-area-inset-bottom,0px))}
.a9p #remove-photo h2{font-size:19px;font-weight:600;margin:4px 0}.a9p #remove-photo :is(select,label,.photo-actions,#remove-name){display:none}.a9p #remove-photo .rm{display:grid;gap:10px;margin-top:12px}
@media(prefers-reduced-motion:reduce){#a9 *,.a9s *,.a9run{animation:none!important}}
`;document.head.append(css);D.classList.add('a9p');
const font=document.createElement('link');font.rel='stylesheet';font.href='https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Inter:opsz,wght@14..32,400..600&display=swap';document.head.append(font);
function theme(){let t='';try{t=(host?host.document.documentElement.dataset.theme:'')||''}catch{}if(!host)try{t=/^(phodem|than)$/.test(localStorage.getItem('ghichu_skin')||'studio')?'dark':'light'}catch{}D.classList.toggle('a9d',t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches)}
if(host)new MutationObserver(theme).observe(host.document.documentElement,{attributes:true,attributeFilter:['data-theme']});theme();

const P={back:'<path d="M15 5l-7 7 7 7"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',play:'<path d="M8 5.500v13l10.500-6.500z"/>',bang:'<path d="M12 5v9M12 18.500v.01"/>',q:'<path d="M6 12h12"/>',chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',re:'<path d="M20 11a8 8 0 1 0-2.300 5.700M20 5v6h-6"/>',fol:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',bin:'<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'};
const I=k=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+P[k]+'</svg>';
const Bt=(a,c,h,x='')=>'<button type="button" class="'+c+'" data-a="'+a+'" '+x+'>'+h+'</button>';
const DN=['CN','T2','T3','T4','T5','T6','T7'];
const root=document.createElement('div');root.id='a9';
root.innerHTML='<div class="lh"></div><div id="a9err"></div><div class="now" role="status"></div><div class="pg"></div><div class="ft"></div>';
document.body.prepend(root);
const [head,errBox,now,pg,foot]=root.children;
errBox.append(byId('cfgp'),panel);foot.append(stat,byId('quota'));
errBox.addEventListener('click',e=>{if(e.target.closest('#a9-errors h2'))errBox.classList.toggle('a9eo')});
const sheets=document.createElement('div');sheets.className='a9s';document.body.append(sheets);

let day=0,cell=-1,sheet='',slot='0h',last=null,listAt=0,E=[],line=null,tried='',dir='',tm;
const cached=L.loadFiles();
const dts=d=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate()-d).getTime()};
const dl=d=>{const t=new Date(dts(d));return d===0?'Hôm nay':d===1?'Hôm qua':DN[t.getDay()]+' '+t.getDate()+'/'+(t.getMonth()+1)};
const files=()=>S.files.size?[...S.files.values()]:cached.f;
function calc(){
  const n=Date.now(),f=files();
  if(!f.length&&!listAt){E=[];line=null;return}
  const r=L.live(L.mask(L.build(f,n),listAt||cached.at,n),last,L.command(),n);E=r.E;line=r.now;
}
const cells=d=>L.dayCells(E,dts(d));
const done=c=>c.filter(e=>['ok','bad','miss'].includes(e.st));
const hh=e=>p2(new Date(e.ts).getHours())+'h';
function put(el,h){if(el._h!==h){el._h=h;el.innerHTML=h;return true}}
function left(ts){const m=Math.max(1,Math.ceil((ts-Date.now())/6e4)),h=Math.floor(m/60);return'còn '+(h?h+' giờ ':'')+(m%60||!h?m%60+' phút':'')}
function nextSlot(){const n=Date.now();for(let o=0;o<2;o++)for(const h of SL){const t=L.atSlot(dts(-o),h);if(t>n)return t}}
function section(e){
  const st=e.st==='run'?e.was:e.st;
  if(!e.p){if(st!=='miss'||e.st==='run')return'';
    return'<section class="ca" data-t="'+e.ts+'"><div class="ct"><b>'+hh(e)+'</b><span class="miss">'+L.TX.miss+'</span>'+(day===0?Bt('retry:'+e.ts,'lnk','Chạy lại ca'):'')+'</div>'+(e.fail?'<ul class="er" style="margin:0"><li>'+esc(e.fail)+'</li></ul>':e.note?'<p class="nt">'+esc(e.note)+'</p>':'')+'</section>'}
  const f=e.p.f,rec=f.properties?.[recordKey],t=hm(e.p.ts);
  return'<section class="ca" data-t="'+e.ts+'"><div class="ct"><b>'+t+'</b><span class="'+st+'">'+L.TX[st]+'</span></div>'+
    (rec?'<p class="nt">Đã xóa ảnh, vẫn giữ thông tin ca</p>':Bt('zoom:'+esc(f.id),'img','<img class="t" data-id="'+esc(f.id)+'" referrerpolicy="no-referrer" draggable="false" alt="Ảnh ghép ca '+t+', '+L.TX[st]+'">','aria-label="Xem ảnh ca '+t+' toàn màn hình"'))+
    (e.p.d.length?'<ul class="er">'+e.p.d.map(x=>'<li>'+esc(x.t)+'</li>').join('')+'</ul>':'')+'</section>';
}
function clock(){
  let h='',c='now';
  if(day===0&&E.length){
    const inList=line&&line.fail&&E.some(e=>e.ts===line.slot&&e.fail);
    if(line&&!inList){c+=line.fail?' bad':' on';h=(line.fail?'':'<i></i>')+'<span><b>'+esc(line.label)+'</b> '+esc(line.text)+'</span>'+(line.fail?Bt('retry:'+(line.slot??''),'lnk','Chạy lại ca'):'')}
    else{const t=nextSlot();h='<span>Ca '+p2(new Date(t).getHours())+'h '+left(t)+'</span>'}
  }
  else if(day>6)h=Bt('day:0','lnk','Về hôm nay','style="margin:0;padding:0"');
  now.className=c;now.hidden=!h;put(now,h);
}
function paint(){
  calc();
  const C=cells(day),w=Math.floor(day/7)*7,dn=done(C),ic={bad:'bang',miss:'q'};
  put(head,'<div class="hd">'+Bt('close','ib',I('back'),'aria-label="Quay lại"')+'<h2>'+dl(day)+'<small>'+(E.length?C.filter(e=>e.st==='ok').length+'/'+dn.length+' ca bình thường':'Arknights log')+'</small></h2>'+Bt('sheet:run','ib',I('play'),'aria-label="Chạy ca"')+Bt('sheet:more','ib',I('more'),'aria-label="Thêm"')+'</div>'+
    '<div class="wk">'+[6,5,4,3,2,1,0].map(i=>{const d=w+i;return Bt('day:'+d,'',DN[new Date(dts(d)).getDay()]+L.ring(cells(d),30,4),'aria-pressed="'+(d===day)+'" aria-label="'+dl(d)+'"')}).join('')+'</div>'+
    '<div class="sf">'+C.map((e,i)=>Bt('slot:'+i,e.st,(ic[e.st]?I(ic[e.st]):'')+hh(e),'aria-pressed="'+(i===cell)+'" aria-label="Ca '+hh(e)+', '+L.TX[e.st]+'"')).join('')+'</div>');
  clock();
  const t0=dts(day),list=E.filter(e=>dayStart(e.ts)===t0).sort((a,b)=>b.ts-a.ts).map(section).join('');
  const oldest=E.length?Math.min(...E.map(e=>e.ts)):Infinity,need=nextPage&&dts(w+6)<=oldest;
  let tail='';
  if(E.length){
    if(!list&&dn.length===0&&day>0)tail='<p class="nt" style="padding-top:16px">'+(need?'Đang tải ảnh cũ hơn…':'Không có dữ liệu ngày này')+'</p>';
    if(need&&tried===nextPage&&!loadingMore)tail+=Bt('retryold','old','Tải lại ảnh cũ hơn');
    else if(nextPage||dts(w+7)>oldest)tail+=Bt('day:'+(w+7),'old','Xem 7 ngày trước đó',loadingMore?'disabled':'');
  }else tail='<p class="nt" style="padding-top:16px">'+esc(stat.textContent)+'</p>';
  if(put(pg,list+tail)){
    const have=[...pg.querySelectorAll('img.t')];
    have.forEach(im=>{const f=files().find(x=>x.id===im.dataset.id);if(!f)return;S.map[f.id]=f;if(io)io.observe(im);else loadThumb(im)});
  }
  foot.hidden=!E.length;
  if(dir){pg.classList.remove('r','l');void pg.offsetWidth;pg.classList.add(dir);dir=''}
  if(sheet==='week')drawSheet();
  /* tuần đang xem chưa có đủ ảnh: tự tải tiếp, mỗi trang chỉ thử một lần */
  if(need&&!loadingMore&&tried!==nextPage){tried=nextPage;setTimeout(()=>listPhotos(tried),0)}
}
/* thay phần vẽ của trang gốc */
render=toTop=>{if(S.files.size)L.saveFiles([...S.files.values()].sort((a,b)=>a.name<b.name?1:-1));paint()};
const upd0=updStatus;updStatus=p=>{listAt=Date.now();upd0(p);paint()};
const quota0=updateQuota;let quotaAt=0;updateQuota=()=>{if(Date.now()-quotaAt<3e5)return;quotaAt=Date.now();return quota0()};
new MutationObserver(()=>{if(!E.length)paint()}).observe(stat,{childList:true,characterData:true,subtree:true});

const toast=t=>{document.querySelector('.a9t')?.remove();const d=document.createElement('div');d.className='a9t';d.setAttribute('role','status');d.textContent=t;document.body.append(d);clearTimeout(tm);tm=setTimeout(()=>d.remove(),2600)};
function drawSheet(){
  panel.append(pairForm,runStat);
  if(!sheet){sheets.innerHTML='';sheets._k='';return}
  let h='';
  if(sheet==='run'){
    const paired=/^[a-f0-9]{64}$/.test(localStorage.getItem('noteeverything_tasker_pair')||'');
    h='<h3>Chạy ca trên A9</h3><p class="de">'+(paired?'Lệnh gửi thẳng tới điện thoại chạy game.':'Nhập mã ghép một lần để máy này điều khiển được điện thoại A9.')+'</p>'+
      (paired?'<div class="run4">'+['0h','5h','8h','16h'].map(x=>Bt('pick:'+x,'',L.taskName(x),'aria-pressed="'+(x===slot)+'"')).join('')+'</div>'+Bt('go','big','Chạy '+L.taskName(slot))+'<div style="height:10px"></div>'+Bt('stop','big red','Dừng A9'):'')+'<div class="tk"></div>';
  }else if(sheet==='more')h='<div class="mn">'+Bt('sheet:week','',I('chart')+'Độ ổn định 7 ngày')+Bt('reload','',I('re')+'Làm mới')+Bt('cfg','',I('fol')+'Thư mục và kết nối')+'</div>';
  else if(sheet==='week'){
    let o=0,t=0;const r=[0,1,2,3,4,5,6].map(d=>{const c=cells(d),k=c.filter(e=>e.st==='ok').length,n=done(c).length;o+=k;t+=n;return'<div class="wd"><b style="font-weight:500">'+(d?DN[new Date(dts(d)).getDay()]+' '+new Date(dts(d)).getDate():'Hôm nay')+'</b><div class="bars" aria-hidden="true">'+c.map(e=>'<i class="'+e.st+'"></i>').join('')+'</div><span>'+k+'/'+n+' ổn</span></div>'}).join('');
    h='<h3>'+o+'/'+t+' ca bình thường</h3><p class="de">Trong 7 ngày gần nhất</p><div style="margin-top:12px">'+r+'</div>';
  }
  const same=sheets._k===sheet;sheets._k=sheet;
  sheets.innerHTML=Bt('sheet:','dim','','aria-label="Đóng"')+'<div class="sh" role="dialog" aria-modal="true"'+(same?' style="animation:none"':'')+'><div class="grab"></div>'+h+'</div>';
  sheets.querySelector('.tk')?.append(pairForm,runStat);
}
pairForm.addEventListener('submit',()=>setTimeout(()=>{if(sheet==='run')drawSheet();poll()},0));
const trigger=k=>{const b=panel.querySelector('[data-tasker-slot="'+k+'"]');if(!b||b.disabled){toast('Đang gửi lệnh trước, thử lại sau vài giây');return}b.click();[600,2500,6000].forEach(t=>setTimeout(poll,t))};
function goDay(d){if(d<0||d===day)return;dir=d>day?'l':'r';day=d;cell=-1;paint();scrollTo(0,0)}
function closePage(){if(host){host.document.getElementById('dvX')?.click();return}location.href='./index.html'}
let hold=0;
function act(a){
  const i=a.indexOf(':'),k=i<0?a:a.slice(0,i),v=i<0?'':a.slice(i+1);
  switch(k){
    case'close':closePage();break;
    case'day':goDay(+v);break;
    case'slot':{const e=cells(day)[+v],s=pg.querySelector('[data-t="'+e.ts+'"]');
      if(s){cell=+v;hold=Date.now()+700;paint();scrollTo({top:s.offsetTop-head.offsetHeight,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
      else if(e.st==='run')scrollTo({top:0,behavior:'smooth'});
      else toast(e.st==='pend'?'Ca '+hh(e)+' '+left(e.ts):'Ca '+hh(e)+': '+L.TX[e.st].toLowerCase());break}
    case'zoom':{const f=S.files.get(v)||S.map[v];if(f){byId('a9rm').hidden=!S.files.has(v);byId('a9rm').dataset.id=v;showPhoto(f)}break}
    case'retry':slot=v?L.taskOf(new Date(+v).getHours()):(last?.slot||'0h');sheet='run';drawSheet();break;
    case'retryold':tried='';paint();break;
    case'sheet':sheet=v;drawSheet();break;
    case'pick':slot=v;drawSheet();break;
    case'go':case'stop':trigger(k==='go'?slot:'stop');sheet='';drawSheet();day=0;cell=-1;paint();scrollTo(0,0);toast(k==='go'?'Đang gửi lệnh chạy '+L.taskName(slot):'Đang gửi lệnh dừng A9');break;
    case'reload':sheet='';drawSheet();if(!bridgeUrl||!bridgeToken){byId('cfgp').hidden=false;scrollTo(0,0);break}toast('Đang làm mới…');poll();listPhotos('',false,true).then(()=>toast(stat.textContent));break;
    case'cfg':sheet='';drawSheet();byId('cfgp').hidden=!byId('cfgp').hidden;scrollTo(0,0);break;
  }
}
let sw=false;
document.addEventListener('click',e=>{if(sw){sw=false;e.stopPropagation();e.preventDefault();return}const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)},true);
/* báo kết quả gửi lệnh (lỗi mạng, chờ 10 giây...) khi bảng chạy ca đã đóng */
new MutationObserver(()=>{const t=runStat.textContent;if(!sheet&&t&&!/^\S+( · )/.test(t)&&t!=='Đang gửi lệnh…')toast(t);poll()}).observe(runStat,{childList:true,characterData:true,subtree:true});
/* vuốt ngang đổi ngày */
let x0=null,y0=0;
root.addEventListener('touchstart',e=>{x0=e.touches.length===1&&e.target.closest('.pg,.now')?e.touches[0].clientX:null;y0=e.touches[0].clientY},{passive:true});
root.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){sw=true;setTimeout(()=>sw=false,60);goDay(day+(dx>0?1:-1))}},{passive:true});
addEventListener('scroll',()=>{if(Date.now()<hold)return;const y=scrollY+head.offsetHeight+60;let t=null;pg.querySelectorAll('.ca').forEach(s=>{if(t===null||s.offsetTop<=y)t=+s.dataset.t});
  const i=scrollY<8?-1:cells(day).findIndex(e=>e.ts===t);if(i!==cell){cell=i;head.querySelectorAll('.sf button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));head._h=''}},{passive:true});

/* xem ảnh: ảnh ngang xoay dọc cho đầy màn hình */
viewer.insertAdjacentHTML('beforeend','<button type="button" class="zx" id="a9x" aria-label="Đóng ảnh">'+I('close')+'</button><button type="button" class="zx zb" id="a9rm" aria-label="Xóa ảnh">'+I('bin')+'</button>');
byId('a9x').onclick=()=>viewer.close();
byId('a9rm').onclick=()=>{const f=S.files.get(byId('a9rm').dataset.id);viewer.close();openRemove(f)};
function fit(){const w=original.naturalWidth,h=original.naturalHeight;if(!w||!viewer.open)return;turn=w>h;const k=turn?Math.min(innerHeight/w,innerWidth/h):Math.min(innerWidth/w,innerHeight/h);original.style.width=w*k+'px';original.style.height=h*k+'px';apply()}
original.addEventListener('load',fit);addEventListener('resize',fit);

/* xóa ảnh: ba nút thay cho danh sách chọn */
byId('remove-title').textContent='Xóa ảnh ca này?';
removeStatus.insertAdjacentHTML('afterend','<div class="rm"><button type="button" class="big red" data-rm="archive">Xóa ảnh, giữ thông tin ca</button><button type="button" class="big red" data-rm="delete">Xóa cả ảnh và thông tin</button><button type="button" class="big sub" data-rm="trash">Chuyển vào Thùng rác</button><button type="button" class="big sub" data-rm="">Hủy</button></div>');
const rmText=()=>{if(!removing)removeStatus.textContent='Ảnh xóa vĩnh viễn sẽ không khôi phục được.'};
const open0=openRemove;openRemove=f=>{open0(f);rmText()};
removeDialog.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');
  if(b){if(removing)return;if(!b.dataset.rm){removeDialog.close();return}removeMode.value=b.dataset.rm;byId('remove-form').requestSubmit()}
  else if(e.target===removeDialog&&!removing)removeDialog.close()});

/* nút Back của máy: đóng bảng đang mở trước, rồi mới đóng log */
window.a9Back=()=>{if(removeDialog.open){if(!removing)removeDialog.close();return true}if(sheet){sheet='';drawSheet();return true}return false};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!viewer.open&&window.a9Back())e.preventDefault()});

/* cập nhật: đang có ca chờ ảnh thì hỏi trạng thái mỗi 5 giây, danh sách ảnh mỗi 30 giây */
const shown=()=>!document.hidden&&(!hostPanel||hostPanel.classList.contains('open'));
let polling=false,sAt=0,lAt=Date.now();
async function poll(){if(polling)return;polling=true;sAt=Date.now();try{last=await L.status()}catch{}polling=false;paint()}
setInterval(()=>{if(!shown())return;const n=Date.now(),busy=line&&!line.fail,stale=E.some(e=>e.stale);
  if(n-sAt>=(busy?4500:20000))poll();else paint();
  if((stale&&n-lAt>=1e4||busy&&n-lAt>=3e4)&&bridgeUrl&&bridgeToken){lAt=n;listPhotos('',false,true)}},5000);
const wake=()=>{if(!shown())return;theme();poll();if(Date.now()-listAt>6e4&&bridgeUrl&&bridgeToken)listPhotos('',false,true)};
document.addEventListener('visibilitychange',wake);
if(hostPanel){let was=true;new MutationObserver(()=>{const o=hostPanel.classList.contains('open');if(o&&!was){day=0;cell=-1;paint();scrollTo(0,0);wake()}if(!o){sheet='';drawSheet()}was=o}).observe(hostPanel,{attributes:true,attributeFilter:['class']})}
paint();poll();
})();
