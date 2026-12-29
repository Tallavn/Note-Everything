/* Tính ca Arknights từ tên ảnh ghép + trạng thái điện thoại A9. Dùng chung: drive-photos.html (log) và index.html (vòng 6 ca cạnh nút cài đặt). */
window.A9L=(()=>{
const SL=[0,5,8,13,16,21],GRACE=30*6e4,TOL=90*6e4,DAYS=14;
const recordKey='arknightsOriginal';
const p2=n=>('0'+n).slice(-2);
/* Tên file ghep_YYYYMMDD_HHMMSS_MUC_uuid.png -> giờ + mức. Mỗi ảnh vào khung giờ gần nhất (lệch tối đa 90 phút, kể cả qua nửa đêm) */
const ROOMN=r=>({F:'Factory ',T:'Trading Post '}[r[0]]||'')+r.slice(1),MISSN={CC:'Control Center',FAC:'Factory',TRADE:'Trading Post',P2:'Power Plant 2',HR:'HR'};
const teamAt=h=>SL.findLastIndex(start=>start<=h)%2+1;
/* Tên file: ghep_YYYYMMDD_HHMMSS_[THIEUANH_][CANHBAO_][SAIDOIHINH_][mã chi tiết_…][uuid].png. Mã chi tiết do app ghép ảnh ghi: MORALE-SHAMARE-59, DIS-F2-Weedy, ROOMWARN-T1, STOPPED, MISS-FAC, LINEUP-F3 */
function details(tk,team){const d=[];
  tk.forEach(t=>{const a=t.split('-');
    if(a[0]==='MORALE'&&a.length>=3)d.push({c:'b',t:a[1]+' morale '+(a[2]==='LE25'?'≤25%':a[2]+'%')+' (dưới mốc cảnh báo)'});
    else if(a[0]==='DIS'&&a.length>=3)d.push({c:'b',t:ROOMN(a[1])+': '+a[2]+' Distracted (hết morale)'});
    else if(a[0]==='ROOMWARN')d.push({c:'b',t:ROOMN(a[1])+': có dấu ⚠ (phòng có vấn đề)'});
    else if(t==='STOPPED')d.push({c:'b',t:'Có phòng Stopped (dừng hoạt động)'});
    else if(a[0]==='MISS'&&MISSN[a[1]])d.push({c:'w',t:'Thiếu ảnh '+MISSN[a[1]]});
    else if(a[0]==='LINEUP'&&a[1])d.push({c:'w',t:ROOMN(a[1])+': sai operator cho ca Team '+team})});
  const up=tk.map(x=>x.toUpperCase());
  if(up.includes('THIEUANH')&&!d.some(x=>/^Thiếu ảnh/.test(x.t)))d.push({c:'w',t:'Thiếu ảnh khi ghép'});
  if(up.includes('SAIDOIHINH')&&!d.some(x=>/sai operator/.test(x.t)))d.push({c:'w',t:'Sai đội hình cho ca Team '+team});
  if(up.includes('CANHBAO')&&!d.some(x=>x.c==='b'))d.push({c:'b',t:'Có cảnh báo, chưa có mã chi tiết — xem trong ảnh'});
  return d}
function parse(f){const m=/^ghep_(\d{4})(\d\d)(\d\d)_(\d\d)(\d\d)(\d\d)((?:_[^_.]+)*)/.exec(f.name);if(!m)return null;
  const tk=m[7].split('_').filter(x=>x&&!/^[0-9a-f]{8}-[0-9a-f-]+$/i.test(x)),up=tk.map(x=>x.toUpperCase()),
    d=details(tk,teamAt(+m[4])),bad=d.length>0||up.some(x=>x==='CANHBAO'||x==='THIEUANH'||x==='SAIDOIHINH');
  return{f,ts:new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime(),bad,d}}
/* Khung cố định giữ nhãn HH:00; khi có ảnh thì nhãn đổi thành giờ thực của ảnh (lấy từ tên file) */
const hms=ts=>{const d=new Date(ts);return p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds())};
const hm=ts=>{const d=new Date(ts);return p2(d.getHours())+':'+p2(d.getMinutes())};
function build(files,now){
  const originals=new Set(files.filter(f=>!f.properties?.[recordKey]).map(f=>f.id)),records=new Set();
  const P=files.filter(f=>{const id=f.properties?.[recordKey];if(!id)return true;
    if(originals.has(id)||records.has(id))return false;records.add(id);return true
  }).map(parse).filter(Boolean).sort((a,b)=>a.ts-b.ts),slots={},extra=[],E=[];
  P.forEach(p=>{let best=null;const d=new Date(p.ts);
    for(let o=-1;o<=1;o++)SL.forEach(h=>{const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()+o,h).getTime(),df=Math.abs(p.ts-t);if(df<=TOL&&(!best||df<best.df))best={t,df}});
    if(best){const s=slots[best.t]||(slots[best.t]={n:0});s.p=p;s.n++}else extra.push(p)});
  const td=new Date(now),t0=new Date(td.getFullYear(),td.getMonth(),td.getDate());
  let cur=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()-(DAYS-1));
  if(P.length){const d0=new Date(P[0].ts);cur=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate())}
  while(cur<=t0){SL.forEach(h=>{const t=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate(),h).getTime(),s=slots[t];
      if(!s&&P.length&&t<P[0].ts-TOL)return;
      E.push({ts:t,label:s?hm(s.p.ts):p2(h)+':00',p:s?s.p:null,n:s?s.n:0,st:s?(s.p.bad?'bad':'ok'):(now>t+GRACE?'miss':'pend')})});
    cur=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()+1)}
  extra.forEach(p=>{const d=new Date(p.ts);E.push({ts:p.ts,label:hm(p.ts),p,n:1,st:p.bad?'bad':'ok'})});
  return E.sort((a,b)=>{const x=dayStart(a.ts),y=dayStart(b.ts);
    if(x!==y)return x===+t0?-1:y===+t0?1:y-x;
    if((a.st==='pend')!==(b.st==='pend'))return a.st==='pend'?1:-1;
    if(a.st==='pend')return a.ts-b.ts;
    return (b.p?b.p.ts:b.ts)-(a.p?a.p.ts:a.ts)})}
function dayStart(ts){const d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()}

/* ===== Trạng thái đang chạy =====
   Task theo lịch và task bấm từ app là cùng 4 task trên A9, cả hai đều PUT /ghichu/tasker-<channel>-status:
   {slot:'0h'|'5h'|'8h'|'16h', step:'Đang chạy Arknights', state:running|done|error|stopped, startedAt, updatedAt, finishedAt}. 5h = Non-swap (ca 5h, 13h, 21h). */
const FB='https://note-everything-65971-default-rtdb.asia-southeast1.firebasedatabase.app/ghichu/',PAIR='noteeverything_tasker_pair';
const CMD_TTL=5*6e4+15000;
let chan='',chanOf='';
async function channel(){
  const pair=localStorage.getItem(PAIR)||'';
  if(!/^[a-f0-9]{64}$/.test(pair)||!globalThis.crypto?.subtle)return '';
  if(chanOf!==pair){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pair));
    chan=Array.from(new Uint8Array(d),b=>b.toString(16).padStart(2,'0')).join('');chanOf=pair}
  return chan;
}
async function status(){
  const c=await channel();if(!c)return null;
  const r=await fetch(FB+'tasker-'+c+'-status.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const d=await r.json();return d&&typeof d==='object'&&d.step?d:null;
}
/* Lệnh vừa bấm trên máy này, điện thoại chưa kịp báo bước nào */
function command(){
  if(!chan)return null;
  try{return(JSON.parse(localStorage.getItem(PAIR+'_history_'+chan))||[]).filter(c=>c.protocol==='mailbox').reduce((a,c)=>!a||c.sentAt>a.sentAt?c:a,null)}catch{return null}
}
const atSlot=(day,h)=>{const d=new Date(day);return new Date(d.getFullYear(),d.getMonth(),d.getDate(),h).getTime()};
const taskOf=h=>h===0||h===8||h===16?h+'h':'5h';
const taskName=s=>s==='5h'?'Non-swap':s;
/* Lượt chạy bắt đầu lúc ts thuộc khung giờ nào (cùng quy tắc với ảnh: lệch tối đa 90 phút); ngoài khung thì null */
function slotAt(ts){let b=null;for(let o=-1;o<=1;o++)SL.forEach(h=>{const x=new Date(ts),t=new Date(x.getFullYear(),x.getMonth(),x.getDate()+o,h).getTime(),df=Math.abs(ts-t);if(df<=TOL&&(!b||df<b.df))b={t,df}});return b&&b.t}
/* Thêm trạng thái "đang chờ" vào danh sách ca của build().
   Trả về {E, now}: E là danh sách ca (st thêm 'run' = xanh dương), now là dòng đang chạy hoặc null. */
function live(E,st,cmd,now){
  let line=null;
  const photo=from=>E.some(e=>e.p&&e.p.ts>=from-6e4);
  const S=st&&(Number(st.startedAt)||Number(st.updatedAt))?{...st,at:Number(st.startedAt)||Number(st.updatedAt),up:Number(st.updatedAt)||Number(st.startedAt)}:null;
  if(cmd&&cmd.slot!=='stop'&&now-cmd.sentAt<CMD_TTL&&!(S&&S.up>=cmd.sentAt-5000))
    line={at:cmd.sentAt,task:cmd.slot,step:cmd.state==='received'?'Điện thoại đã nhận lệnh':'Đã gửi lệnh, chờ điện thoại nhận'};
  else if(S&&now-S.at<GRACE&&!photo(S.at)){
    if(S.state==='running')line={at:S.at,task:S.slot,step:S.step};
    else if(S.state==='done')line={at:S.at,task:S.slot,step:'Đã chạy xong, chờ ảnh'};
    else line={at:S.at,task:S.slot,step:S.step,fail:true};
  }
  const slot=line&&slotAt(line.at);let hit=false;
  /* quá 30 phút không có ảnh nhưng điện thoại vẫn đang báo bước mới */
  const late=S&&S.state==='running'&&now-S.at>=GRACE&&now-S.up<GRACE&&!photo(S.at)?slotAt(S.at):null;
  const out=E.map(e=>{
    const mine=slot===e.ts;
    /* chạy lại ca đã có ảnh hoặc đã quá 30 phút: ô ca xanh dương trong lúc chạy; lượt mới bị lỗi thì giữ kết quả cũ */
    if(mine&&!line.fail)return{...e,st:'run',was:e.st};
    if(late===e.ts&&e.st==='miss')return{...e,note:'Điện thoại vẫn báo: '+S.step};
    if(e.st!=='pend'||e.ts>now)return e;
    if(mine){hit=true;return{...e,st:'miss',fail:line.step}}
    if(!line)line={at:e.ts,task:taskOf(new Date(e.ts).getHours()),step:'Đang chờ ảnh',wait:true,slot:e.ts};
    return{...e,st:'run'};
  });
  if(line&&line.fail&&!hit&&S.state==='stopped')line=null;
  if(line){line.slot??=slot;line.label=line.slot!=null?p2(new Date(line.slot).getHours())+'h':taskName(line.task)||'A9';
    line.min=Math.max(0,Math.floor((now-line.at)/6e4));line.text=line.fail?line.step:line.step+', '+(line.min?'đã '+line.min+' phút':'chưa đầy 1 phút')}
  return{E:out,now:line};
}
/* Dòng "đã và đang làm gì" của cả ca: có từ lúc A9 bắt đầu tới khi báo hoàn thành (kể cả khi ảnh đã về mà FGO còn chạy).
   Trả về {done:[{t,bad}], step, min} hoặc null. errs: lỗi A9 đã gửi, để việc hỏng không bị ghi là đã xong. */
const JOBS=[[/^Đang chạy Arknights/,'Arknights'],[/^Đang ghép/,'Ghép ảnh','ảnh'],[/^Đang chạy FGO/,'FGO']],FLOW_TTL=90*6e4;
function flow(st,errs,now){
  if(!st||st.state!=='running'||!st.step)return null;
  const up=Number(st.updatedAt)||Number(st.startedAt),from=Number(st.startedAt)||up;
  if(!up||now-up>FLOW_TTL)return null;
  let i=JOBS.findIndex(j=>j[0].test(st.step));if(i<0)i=/^(Bắt đầu|Đang dọn máy)/.test(st.step)?0:JOBS.length;
  const bad=t=>(errs||[]).some(e=>e.at>=from-6e4&&String(e.stage||'').startsWith(t));
  return{done:JOBS.slice(0,i).map(j=>({t:j[2]||j[1],bad:bad(j[1])})),step:st.step.replace(/^Xong FGO, đ/,'Đ'),min:Math.max(0,Math.floor((now-up)/6e4))};
}
/* Danh sách ảnh lấy lúc `at`: ca chưa hết 30 phút chờ ở thời điểm đó thì chưa được kết luận là thiếu ảnh (vừa quá giờ: vẫn coi là đang chờ) */
const mask=(E,at,now)=>E.map(e=>e.st==='miss'&&at<e.ts+GRACE?{...e,st:now<e.ts+GRACE+12e4?'pend':'none',stale:true}:e);
/* 6 ô ca của một ngày; none = chưa tải hoặc trước khi có log */
function dayCells(E,day){const m=new Map(E.map(e=>[e.ts,e]));return SL.map(h=>{const t=atSlot(day,h);return m.get(t)||{ts:t,label:p2(h)+':00',p:null,n:0,st:t>Date.now()?'pend':'none'}})}
const TX={ok:'Bình thường',bad:'Có cảnh báo',miss:'Không nhận được ảnh',pend:'Chưa tới giờ',run:'Đang chạy, chờ ảnh',none:'Chưa có dữ liệu'};
/* Vòng 6 đoạn. Màu lấy từ biến --a9-ok, --a9-bad, --a9-miss, --a9-run, --a9-pend */
function ring(cells,z,w){const r=(z-w)/2,c=2*Math.PI*r,g=w*1.55,l=c/6-g;
  return'<svg class="a9r" width="'+z+'" height="'+z+'" viewBox="0 0 '+z+' '+z+'" fill="none" aria-hidden="true">'+cells.map((e,i)=>'<circle'+(e.st==='run'?' class="a9run"':'')+' cx="'+z/2+'" cy="'+z/2+'" r="'+r+'" stroke="var(--a9-'+(e.st==='none'?'pend':e.st)+')" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+l.toFixed(2)+' '+(c-l).toFixed(2)+'" transform="rotate('+(-90+i*60+g/c*180).toFixed(2)+' '+z/2+' '+z/2+')"/>').join('')+'</svg>'}
/* Danh sách ảnh trang đầu, để vòng ngoài màn ghi chú có ngay kết quả */
const FK='a9_log_files';
function saveFiles(files){try{localStorage.setItem(FK,JSON.stringify({at:Date.now(),f:files.slice(0,60).map(f=>({id:f.id,name:f.name,properties:f.properties?.[recordKey]?{[recordKey]:f.properties[recordKey]}:undefined}))}))}catch{}}
function loadFiles(){try{const d=JSON.parse(localStorage.getItem(FK));return d&&Array.isArray(d.f)?d:{at:0,f:[]}}catch{return{at:0,f:[]}}}
return{SL,GRACE,TOL,DAYS,recordKey,p2,parse,build,hm,hms,dayStart,channel,status,command,atSlot,taskOf,taskName,slotAt,live,flow,mask,dayCells,TX,ring,FK,saveFiles,loadFiles};
})();
