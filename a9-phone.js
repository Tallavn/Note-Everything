/* Arknights log bản điện thoại (theo "Demo Arknights log 4", phương án 4: lưới tự đổi cỡ, mở sẵn 3 cột). Chỉ chạy khi cửa sổ chính <= 700px; máy tính giữ giao diện cũ trong drive-photos.html.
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
.lh{position:sticky;top:0;z-index:5;background:var(--bg);margin:0 -20px;padding:env(safe-area-inset-top,0px) 20px 4px}
.lh .hd{display:flex;align-items:center;height:60px;padding-top:8px;margin:0 -10px;gap:2px;font-size:inherit}
#a9 .ib{width:44px;height:44px;display:grid;place-items:center;color:var(--on);border-radius:12px;flex:none;background:none}
.lh h2{font-size:clamp(17px,5vw,20px);font-weight:600;flex:1;line-height:1.2;min-width:0;white-space:nowrap}#a9 .ib:disabled{opacity:.25}
@keyframes a9bl{50%{opacity:.35}}
#a9 .now{display:flex;align-items:center;gap:8px;min-height:44px;color:var(--mu);font-size:14.5px;padding-top:4px}
#a9 .now.on{color:var(--tagc);font-size:16px}#a9 .now b{font-weight:600;font-variant-numeric:tabular-nums}#a9 .now i{animation:a9bl 1.8s ease-in-out infinite;width:9px;height:9px;border-radius:50%;background:var(--ac);flex:none}
#a9 .now.bad{color:var(--bad)}#a9 .now span{min-width:0}
#a9 .now.fl{gap:12px;font-size:clamp(12.5px,3.6vw,14px);padding:0;white-space:nowrap}#a9 .fl .dn{display:flex;gap:10px;flex:0 9 auto;overflow:hidden}#a9 .fl .dn span{display:inline-flex;align-items:center;gap:3px;flex:none}#a9 .fl .dn .bad{color:var(--bad)}#a9 .fl .dn svg.i{width:14px;height:14px;stroke-width:2.6;color:var(--ok)}#a9 .fl .dn .bad svg.i{color:inherit}
#a9 .fl .do{display:flex;align-items:center;gap:7px;color:var(--tagc);font-weight:600;flex:0 1 auto;min-width:0;max-width:100%}#a9 .fl .do span{overflow:hidden;text-overflow:ellipsis}#a9 .now.fl .do i{width:8px;height:8px}
#a9 .lnk{color:var(--tagc);min-height:44px;margin:-11px 0 -11px auto;padding:0 0 0 12px;display:inline-flex;align-items:center;white-space:nowrap;flex:none}
.pg{margin:0 -20px;padding:0 3px;min-height:46vh;display:grid;gap:3px;grid-template-columns:repeat(3,1fr);touch-action:pan-y;user-select:none;-webkit-user-select:none}
.pg.n2{grid-template-columns:repeat(2,1fr)}.pg.n1{grid-template-columns:1fr;gap:10px;padding:0}
.pg>:is(.dh,.nt,.old){grid-column:1/-1}.dh{display:flex;gap:8px;align-items:baseline;padding:10px 10px 3px;font-weight:600}.dh i{font-style:normal;font-weight:400;font-size:13px;color:var(--mu)}.dh i.bad{color:var(--bad)}.n1 .dh{padding:10px 20px 0}
#a9 .c{position:relative;display:block;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:4px;background:#0c1016;line-height:0}
#a9 .c img{display:block;width:100%;height:100%;min-height:0;aspect-ratio:auto;object-fit:cover;object-position:top;border-radius:0;background:none;-webkit-user-drag:none}
#a9 .c.bad::after,#a9 .c.run::after{content:"";position:absolute;inset:0;border:2.5px solid #ff3b52;border-radius:4px;pointer-events:none}#a9 .c.run::after{border-color:var(--ac);animation:a9bl 1.8s ease-in-out infinite}
#a9 .c.e{text-wrap:balance;display:grid;place-content:center;justify-items:center;text-align:center;padding:4px;font-size:12.5px;line-height:1.25;color:var(--mu);background:none;box-shadow:inset 0 0 0 1px var(--line)}#a9 .c.e b{font-weight:600;font-variant-numeric:tabular-nums}
#a9 .c.e.miss{background:var(--missb);color:var(--miss);box-shadow:none}#a9 .c.e.run{background:var(--tag);color:var(--tagc);box-shadow:none}#a9 .c.e.rec{background:var(--okb);color:var(--ok);box-shadow:none}#a9 .c.e.rec.bad{background:var(--badb);color:var(--bad)}#a9 .c u{color:var(--tagc);text-decoration:none;font-weight:600}
#a9 .c .tag{position:absolute;left:0;right:0;bottom:0;background:var(--ac);color:var(--aci);font-size:12px;line-height:1.3;padding:3px 6px;text-align:center}#a9 .c .er1{display:none}
.n2 .c.e{font-size:14px!important}.n1 .c{border-radius:0!important;aspect-ratio:auto!important}.n1 .c.e{font-size:15px!important;min-height:76px}#a9 .n1 .c img{height:auto;aspect-ratio:auto 16/9}#a9 .n1 .c .er1{display:block;padding:8px 20px 10px;background:var(--badb);color:var(--bad);font-size:14px;line-height:1.4}.n1 .c.bad:not(.rec)::after,.n1 .c.run::after{border-radius:0!important}
/* nhiều ảnh nhất: 4 cột liền nhau, ảnh và chữ cùng thẳng đứng; ngày ghi ở ô đầu của mỗi ngày */
.pg.n4{grid-template-columns:repeat(4,minmax(0,1fr))}.n4 .c[data-d]::before{content:attr(data-d);position:absolute;left:0;bottom:0;z-index:1;padding:2px 6px;border-radius:0 4px 0 4px;background:var(--ink);color:var(--bg);font-size:11px;font-weight:600;line-height:15px}
#a9 .n4 .c.e{padding:2px;font-size:12px;line-height:1.2}.n4 .lg{display:none}.n4 .c.run .lg.st{display:block;font-size:10px;line-height:1.12}#a9 .n4 .c .tag{font-size:10px;padding:2px}.n4 .c[data-d]:is(.run,.miss){padding-bottom:14px!important}
#a9 .nt{color:var(--mu);padding:0 20px;font-size:14.5px}
#viewer .cp{position:absolute;left:0;right:0;bottom:0;padding:14px 78px calc(18px + env(safe-area-inset-bottom,0px)) 18px;min-height:84px;background:linear-gradient(#0b0f1700,#0b0f17e6 22px);color:#fff;font-size:14px;line-height:1.4;pointer-events:none}#viewer .cp b{font-weight:600;font-size:15px}#viewer .cp ul{margin:2px 0 0;padding:0;list-style:none;color:#ff8d9b}#viewer.zm .cp{display:none}
.ok{color:var(--ok)}.bad{color:var(--bad)}.miss{color:var(--miss)}
#a9 .old{display:block;margin:18px auto 0;justify-self:center;padding:0 18px;height:44px;border-radius:12px;background:var(--tag);color:var(--tagc)}#a9 .old:disabled{opacity:.6}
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
#viewer .zx{z-index:2;position:absolute;right:16px;top:calc(20px + env(safe-area-inset-top,0px));width:46px;height:46px;border-radius:50%;background:#000b;color:#fff;display:grid;place-items:center}#viewer .zb{top:auto;bottom:calc(22px + env(safe-area-inset-bottom,0px))}
.a9p #remove-photo{width:100%;max-width:none;margin:auto 0 0;border:0;border-radius:22px 22px 0 0;background:var(--bg);padding:8px 20px calc(30px + env(safe-area-inset-bottom,0px))}
.a9p #remove-photo h2{font-size:19px;font-weight:600;margin:4px 0}.a9p #remove-photo :is(select,label,.photo-actions,#remove-name){display:none}.a9p #remove-photo .rm{display:grid;gap:10px;margin-top:12px}
@media(prefers-reduced-motion:reduce){#a9 *,.a9s *,.a9run{animation:none!important}}
`;document.head.append(css);D.classList.add('a9p');
const font=document.createElement('link');font.rel='stylesheet';font.href='https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Inter:opsz,wght@14..32,400..600&display=swap';document.head.append(font);
function theme(){let t='';try{t=(host?host.document.documentElement.dataset.theme:'')||''}catch{}if(!host)try{t=/^(phodem|than)$/.test(localStorage.getItem('ghichu_skin')||'studio')?'dark':'light'}catch{}D.classList.toggle('a9d',t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches)}
if(host)new MutationObserver(theme).observe(host.document.documentElement,{attributes:true,attributeFilter:['data-theme']});theme();

const P={back:'<path d="M15 5l-7 7 7 7"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',tick:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',play:'<path d="M8 5.500v13l10.500-6.500z"/>',bang:'<path d="M12 5v9M12 18.500v.01"/>',q:'<path d="M6 12h12"/>',chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',re:'<path d="M20 11a8 8 0 1 0-2.300 5.700M20 5v6h-6"/>',fol:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',bin:'<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'};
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

/* z: 0 bốn cột (hơn 7 ngày một màn), 1 ba cột, 2 hai cột, 3 một cột. Mở log luôn về 3 cột */
const ZM=['n4','n3','n2','n1'];
let z=1,sheet='',slot='0h',why='',last=null,listAt=0,E=[],line=null,tm;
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
const lab=e=>e.p?hm(e.p.ts):hh(e);
function cellHtml(e,nx){
  const st=e.st==='run'?e.was:e.st,run=e.st==='run',step=run&&line?line.text:'';
  const t0=new Date(e.ts),dd=t0.getHours()===0&&!t0.getMinutes()?' data-d="'+(dayStart(e.ts)===dts(0)?'Nay':DN[t0.getDay()]+' '+t0.getDate())+'"':'';
  const f=e.p&&e.p.f,rec=f&&f.properties?.[recordKey];
  if(f&&!rec)return'<button type="button" class="c '+st+(run?' run':'')+'" data-a="zoom:'+esc(f.id)+'" data-t="'+e.ts+'"'+dd+' aria-label="Ca '+lab(e)+', '+L.TX[st]+'"><img class="t" data-id="'+esc(f.id)+'" referrerpolicy="no-referrer" draggable="false" alt="">'+(run?'<span class="tag lg st">'+esc(step)+'</span>':'')+(e.p.d.length?'<span class="er1">'+e.p.d.map(x=>esc(x.t)).join('<br>')+'</span>':'')+'</button>';
  const T=(c,h,a)=>'<button type="button" class="c e '+c+'" data-a="'+a+'" data-t="'+e.ts+'"'+dd+'><b>'+lab(e)+'</b>'+h+'</button>';
  if(run)return T('run','<span class="lg st">'+esc(step)+'</span>','info:'+e.ts);
  if(rec)return T('rec '+st,'<span class="lg">Đã xóa ảnh</span>','info:'+e.ts);
  if(st==='miss'){const t=dayStart(e.ts)===dts(0);return T('miss','<span class="lg">'+(e.fail?'A9 báo lỗi':L.TX.miss)+'</span>'+(t?'<u>Chạy lại<span class="lg" style="display:inline"> ca</span></u>':''),(t?'retry:':'info:')+e.ts)}
  return T(st,st==='pend'&&nx===e.ts?'<span class="lg">'+left(e.ts)+'</span>':'','info:'+e.ts);
}
/* chỉ thay ô nào đổi nội dung, để ảnh không nháy lại khi số phút chạy */
function syncPg(items){
  const old=new Map([...pg.children].map(e=>[e._k,e]));let prev=null;
  for(const[k,h]of items){let e=old.get(k);old.delete(k);
    if(!e||e._h!==h){const t=document.createElement('template');t.innerHTML=h;const n=t.content.firstChild;n._k=k;n._h=h;if(e)e.replaceWith(n);e=n;
      const im=n.querySelector('img.t');if(im){const f=files().find(x=>x.id===im.dataset.id);if(f){S.map[f.id]=f;if(io)io.observe(im);else loadThumb(im)}}}
    const at=prev?prev.nextSibling:pg.firstChild;if(at!==e)pg.insertBefore(e,at);prev=e}
  old.forEach(e=>e.remove());
}
function clock(){
  let h='',c='now';
  /* cả ca trên một dòng: việc đã xong, việc đang làm; A9 báo hoàn thành là tắt */
  const f=L.flow(last,window.a9Errs,Date.now());
  if(f){c+=' fl';const part=b=>{const t=f.done.filter(d=>d.bad===b).map(d=>d.t).join(', ');return t&&'<span'+(b?' class="bad"':'')+'>'+I(b?'close':'tick')+esc(t[0].toUpperCase()+t.slice(1))+'</span>'};
    h=(f.done.length?'<span class="dn">'+part(true)+part(false)+'</span>':'')+'<span class="do"><i></i><span>'+esc(f.step)+(f.min?', '+f.min+' phút':'')+'</span></span>'}
  else
  /* ca đang chạy ghi ngay trong ô của ca; chỉ lượt chạy ngoài khung giờ mới cần dòng riêng */
  if(line&&!E.some(e=>e.ts===line.slot&&(e.st==='run'||e.fail))){c+=line.fail?' bad':' on';h=(line.fail?'':'<i></i>')+'<span><b>'+esc(line.label)+'</b> '+esc(line.text)+'</span>'+(line.fail?Bt('retry:'+(line.slot??''),'lnk','Chạy lại ca'):'')}
  now.className=c;now.hidden=!h;put(now,h);
}
function paint(){
  calc();
  put(head,'<div class="hd">'+Bt('close','ib',I('back'),'aria-label="Quay lại"')+'<h2>Arknights log</h2>'+Bt('z:-1','ib',I('minus'),'aria-label="Thu nhỏ ảnh"'+(z?'':' disabled'))+Bt('z:1','ib',I('plus'),'aria-label="Phóng to ảnh"'+(z<3?'':' disabled'))+Bt('sheet:run','ib',I('play'),'aria-label="Chạy ca"')+Bt('sheet:more','ib',I('more'),'aria-label="Thêm"')+'</div>');
  clock();
  const items=[],by=new Map(),nx=nextSlot();E.forEach(e=>{const k=dayStart(e.ts);by.has(k)?by.get(k).push(e):by.set(k,[e])});
  const oldest=E.length?Math.min(...by.keys()):0;let n=E.length?1:0;while(n&&dts(n)>=oldest)n++;
  for(let d=0;d<n;d++){
    const t=dts(d),C=cells(d);
    if(z){const k=x=>C.filter(e=>e.st===x).length,b=k('bad'),m=k('miss');items.push(['d'+t,'<div class="dh">'+dl(d)+(b?'<i class="bad">'+b+' cảnh báo</i>':'')+(m?'<i>'+m+' thiếu ảnh</i>':'')+'</div>'])}
    C.forEach(e=>items.push(['c'+e.ts,cellHtml(e,nx)]));
    /* ảnh chụp ngoài 6 khung giờ (chạy tay) */
    (by.get(t)||[]).filter(e=>!C.some(c=>c.ts===e.ts)).forEach(e=>items.push(['c'+e.ts,cellHtml(e,nx)]));
  }
  if(!E.length)items.push(['m','<p class="nt" style="padding-top:16px">'+esc(stat.textContent)+'</p>']);
  else if(nextPage)items.push(['o',Bt('older','old',loadingMore?'Đang tải…':'Xem ảnh cũ hơn',loadingMore?'disabled':'')]);
  pg.className='pg '+ZM[z];syncPg(items);
  foot.hidden=!E.length;
  if(sheet==='week')drawSheet();
}
/* đổi cỡ, giữ nguyên ca đang nằm ở y (điểm chụm hoặc giữa màn) */
function zoom(d,y=innerHeight/2){
  const n=Math.max(0,Math.min(3,z+d));if(n===z)return;
  let a=null,b=1e9;pg.querySelectorAll('.c').forEach(e=>{const q=e.getBoundingClientRect(),v=Math.abs((q.top+q.bottom)/2-y);if(v<b){b=v;a=e}});
  const k=a&&a._k,top=scrollY<8;z=n;paint();
  if(top){scrollTo(0,0);return}
  const e=[...pg.children].find(x=>x._k===k);if(e){const q=e.getBoundingClientRect();scrollBy(0,(q.top+q.bottom)/2-y)}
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
    const note=why?'<p class="de" style="color:var(--miss)">'+esc(why)+'</p>':'',paired=/^[a-f0-9]{64}$/.test(localStorage.getItem('noteeverything_tasker_pair')||'');
    h='<h3>Chạy ca trên A9</h3>'+note+'<p class="de">'+(paired?'Lệnh gửi thẳng tới điện thoại chạy game.':'Nhập mã ghép một lần để máy này điều khiển được điện thoại A9.')+'</p>'+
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
function closePage(){if(host){host.document.getElementById('dvX')?.click();return}location.href='./index.html'}
function act(a){
  const i=a.indexOf(':'),k=i<0?a:a.slice(0,i),v=i<0?'':a.slice(i+1);
  switch(k){
    case'close':closePage();break;
    case'z':zoom(+v);break;
    case'older':listPhotos(nextPage);break;
    case'info':{const e=E.find(x=>x.ts===+v)||{ts:+v,st:'none'};
      toast(e.st==='pend'?'Ca '+hh(e)+' '+left(e.ts):e.st==='run'&&line?hh(e)+' '+line.text:e.p?'Ca '+lab(e)+': '+L.TX[e.st].toLowerCase()+(e.p.d.length?'. '+e.p.d.map(x=>x.t).join('; '):'')+'. Ảnh đã xóa':'Ca '+hh(e)+' '+dl(Math.round((dts(0)-dayStart(e.ts))/864e5)).toLowerCase()+': '+L.TX[e.st].toLowerCase());break}
    case'zoom':{const f=S.files.get(v)||S.map[v];if(f){caption(f);showPhoto(f)}break}
    case'retry':{const e=E.find(x=>x.ts===+v);why=e?'Ca '+hh(e)+': '+(e.fail||L.TX.miss+(e.note?'. '+e.note:'')):''}slot=v?L.taskOf(new Date(+v).getHours()):(last?.slot||'0h');sheet='run';drawSheet();break;
    case'sheet':why='';sheet=v;drawSheet();break;
    case'pick':slot=v;drawSheet();break;
    case'go':case'stop':trigger(k==='go'?slot:'stop');sheet='';drawSheet();paint();scrollTo(0,0);toast(k==='go'?'Đang gửi lệnh chạy '+L.taskName(slot):'Đang gửi lệnh dừng A9');break;
    case'reload':sheet='';drawSheet();if(!bridgeUrl||!bridgeToken){byId('cfgp').hidden=false;scrollTo(0,0);break}toast('Đang làm mới…');poll();listPhotos('',false,true).then(()=>toast(stat.textContent));break;
    case'cfg':sheet='';drawSheet();byId('cfgp').hidden=!byId('cfgp').hidden;scrollTo(0,0);break;
  }
}
let sw=false;
document.addEventListener('click',e=>{if(sw){sw=false;e.stopPropagation();e.preventDefault();return}const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)},true);
/* báo kết quả gửi lệnh (lỗi mạng, chờ 10 giây...) khi bảng chạy ca đã đóng */
new MutationObserver(()=>{const t=runStat.textContent;if(!sheet&&t&&!/^\S+( · )/.test(t)&&t!=='Đang gửi lệnh…')toast(t);poll()}).observe(runStat,{childList:true,characterData:true,subtree:true});
/* chụm hai ngón để đổi cỡ, mỗi nấc khoảng 1,3 lần */
let g=0;const span=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
root.addEventListener('touchstart',e=>{g=e.touches.length===2?span(e.touches):0},{passive:true});
root.addEventListener('touchmove',e=>{if(!g||e.touches.length<2)return;if(e.cancelable)e.preventDefault();const t=e.touches,q=span(t)/g;if(q>1.3||q<.77){sw=true;g=span(t);zoom(q>1?1:-1,(t[0].clientY+t[1].clientY)/2)}},{passive:false});
root.addEventListener('touchend',e=>{if(g&&e.touches.length<2){g=0;setTimeout(()=>sw=false,60)}},{passive:true});

/* xem ảnh: giữ nguyên chiều ảnh gốc, vừa khung màn hình */
viewer.insertAdjacentHTML('beforeend','<button type="button" class="zx" id="a9x" aria-label="Đóng ảnh">'+I('close')+'</button><button type="button" class="zx zb" id="a9rm" aria-label="Xóa ảnh">'+I('bin')+'</button><div class="cp" id="a9cp" role="status"></div>');
let cur='';
function caption(f){cur=f.id;byId('a9rm').hidden=!S.files.has(f.id);byId('a9rm').dataset.id=f.id;const p=parse(f);if(!p)return;const d=new Date(p.ts);
  byId('a9cp').innerHTML='<b>'+hm(p.ts)+' '+DN[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)+'</b> '+(p.bad?'Có cảnh báo':'Bình thường')+(p.d.length?'<ul>'+p.d.map(x=>'<li>'+esc(x.t)+'</li>').join('')+'</ul>':'')}
/* sang ca kế: hiện ngay ảnh nhỏ đã có, rồi thay bằng ảnh gốc */
async function step(d){
  const A=E.filter(e=>e.p&&!e.p.f.properties?.[recordKey]).sort((a,b)=>a.p.ts-b.p.ts).map(e=>e.p.f),i=A.findIndex(f=>f.id===cur),f=A[i+d];if(i<0||!f)return;
  const my=++viewToken;setZoom();caption(f);original.alt='Ảnh ghép '+hm(parse(f).ts);photoStatus.textContent='';
  try{await loadImgEl(original,thumbUrl(f.id,'w1200'));const big=new Image();big.referrerPolicy='no-referrer';big.src=thumbUrl(f.id,'w4000');await big.decode();if(my===viewToken)original.src=big.src}
  catch{if(my!==viewToken||original.naturalWidth)return;try{const u=await blob(f);if(my===viewToken)await loadImgEl(original,u)}catch(e){if(my===viewToken)photoStatus.textContent=e.message}}
}
const apply0=apply;apply=()=>{apply0();viewer.classList.toggle('zm',sc>1)};
/* chưa phóng: chạm nửa dưới hoặc vuốt lên / sang trái là ca sau, ngược lại là ca trước; chạm đúp vẫn là phóng to */
let dn=null,tap=0;
original.addEventListener('pointerdown',e=>{clearTimeout(tap);dn=pts.size===1&&sc===1?{x:e.clientX,y:e.clientY,again:dn&&Date.now()-dn.at<300,at:Date.now()}:null});
original.addEventListener('pointerup',e=>{if(!dn||sc!==1||pts.size)return;const dx=e.clientX-dn.x,dy=e.clientY-dn.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>45)step((Math.abs(dx)>Math.abs(dy)?dx:dy)<0?1:-1);
  else if(!dn.again&&Math.abs(dx)+Math.abs(dy)<8){const d=e.clientY>innerHeight/2?1:-1;tap=setTimeout(()=>{if(viewer.open&&sc===1)step(d)},310)}});
viewer.addEventListener('close',()=>clearTimeout(tap));
byId('a9x').onclick=()=>viewer.close();
byId('a9rm').onclick=()=>{const f=S.files.get(byId('a9rm').dataset.id);viewer.close();openRemove(f)};
function fit(){const w=original.naturalWidth,h=original.naturalHeight;if(!w||!viewer.open)return;turn=false;const k=Math.min(innerWidth/w,innerHeight/h);original.style.width=w*k+'px';original.style.height=h*k+'px';apply()}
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
setInterval(()=>{if(!shown())return;const n=Date.now(),busy=line&&!line.fail,going=busy||last?.state==='running',stale=E.some(e=>e.stale);
  if(n-sAt>=(going?4500:20000))poll();else paint();
  if((stale&&n-lAt>=1e4||busy&&n-lAt>=3e4)&&bridgeUrl&&bridgeToken){lAt=n;listPhotos('',false,true)}},5000);
const wake=()=>{if(!shown())return;theme();poll();if(Date.now()-listAt>6e4&&bridgeUrl&&bridgeToken)listPhotos('',false,true)};
document.addEventListener('visibilitychange',wake);
if(hostPanel){let was=true;new MutationObserver(()=>{const o=hostPanel.classList.contains('open');if(o&&!was){z=1;paint();scrollTo(0,0);wake()}if(!o){sheet='';drawSheet()}was=o}).observe(hostPanel,{attributes:true,attributeFilter:['class']})}
paint();poll();
})();
