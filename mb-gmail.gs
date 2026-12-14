// Note Everything | MB. Dùng trong dự án Apps Script riêng tư của chủ hộp thư.
// Script properties: NOTE_CODE (mã đồng bộ), MB_ACCOUNT (số tài khoản trích nợ).
const MB_FROM = 'mbebanking@mbbank.com.vn';
const MB_DB = 'https://note-everything-65971-default-rtdb.asia-southeast1.firebasedatabase.app/ghichu/';

function parseMB(html, account) {
  const text = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;|&#xa0;/gi,' ')
    .replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCharCode(parseInt(n.replace(/^x/i,''),/^x/i.test(n)?16:10)))
    .replace(/&amp;/gi,'&').normalize('NFC').replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim();
  const get = re => (text.match(re)||[])[1]||'';
  if ((text.match(/Số tham chiếu/gi)||[]).length!==1 ||
      !/Tình trạng\s*:?\s*Giao dịch thành công(?:\s|$)/i.test(text) ||
      !/Loại giao dịch\s*:?\s*Chuyển tiền/i.test(text)) return;
  const ref=get(/Số tham chiếu\s*:?\s*(\d{6,30})\s/i);
  const debit=get(/Tài khoản trích nợ\s*:?\s*[^()]{1,150}?-\s*(\d+)\s*\(VND\)/i);
  const amount=get(/Số tiền giao dịch\s*:?\s*\(VND\)\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.00)?(?=\s)/i);
  const amt=Number(amount.replace(/,/g,''));
  const m=text.match(/Ngày,\s*giờ giao dịch\s*:?\s*(\d\d)-(\d\d)-(\d{4})\s+(\d\d:\d\d:\d\d)/i);
  if(!ref || debit!==account || !m || !Number.isSafeInteger(amt) || amt<=0)return;
  const day=m[3]+'-'+m[2]+'-'+m[1], local=day+'T'+m[4];
  const ts=Date.parse(local+'+07:00');
  if(!Number.isFinite(ts)||new Date(ts+25200000).toISOString().slice(0,19)!==local)return;
  const memo=get(/Nội dung chuyển tiền\s*:?\s*(.*?)\s*Cách thức lệnh/i)
    .replace(/\d{7,}/g,'…').replace(/[<>]/g,'').slice(0,120);
  const field=get(/Người thụ hưởng\s*:?\s*(.{1,260}?)\s*Số tiền giao dịch/i);
  const parts=field.match(/^(.{1,160}?)\s*[-–]\s*(\d{5,24})(?=\s|\(|$)/);
  const recipient=parts?parts[2]:'';
  // Không gửi cả trường thụ hưởng khi chưa tách được số tài khoản.
  const recipientName=parts?parts[1].replace(/\d{5,}/g,'').replace(/[<>@]/g,'').trim().slice(0,100):'';
  return {ref,ts,day,amt,memo,recipient,recipientName};
}

function verifiedMB(msg){
  if(!/^(?:[^<>]*<mbebanking@mbbank\.com\.vn>|mbebanking@mbbank\.com\.vn)$/i.test(msg.getFrom().trim()))return false;
  const headers=msg.getRawContent().split(/\r?\n\r?\n/,1)[0].replace(/\r?\n[ \t]+/g,' ');
  const auth=(headers.match(/^Authentication-Results:\s*mx\.google\.com;[^\r\n]*/im)||[])[0]||'';
  return /\bdmarc=pass\b[^;]*\bheader\.from=mbbank\.com\.vn(?=[;\s]|$)/i.test(auth);
}

function mbConfig(){
  const p=PropertiesService.getScriptProperties(), account=p.getProperty('MB_ACCOUNT')||'', code=p.getProperty('NOTE_CODE')||'';
  if(!/^\d{5,24}$/.test(account)||!/^[a-zA-Z0-9_-]{8,}$/.test(code))throw Error('Kiểm tra MB_ACCOUNT và NOTE_CODE trong Script Properties.');
  return {account,code,p};
}

function mbRecipient(tx,code){
  if(!tx.recipient)return null;
  const bytes=Utilities.computeHmacSha256Signature('mb-rule:'+tx.recipient+':'+tx.amt,code);
  const key=5000000000000000+bytes.slice(0,6).reduce((n,b)=>n*256+(b&255),0);
  return {key,tail:tx.recipient.slice(-4),amt:tx.amt,original:'MB · '+(tx.memo||'Chuyển tiền'),cat:guessCat(tx.memo,false)};
}

function readMBResult(url){
  let res;
  try{
    res=UrlFetchApp.fetch(url,{method:'get',muteHttpExceptions:true,followRedirects:false});
  }catch(e){throw Error('Không kết nối được khi đọc lại Note.')}
  if(res.getResponseCode()!==200)throw Error('Đọc lại Note thất bại, HTTP '+res.getResponseCode());
  try{return JSON.parse(res.getContentText())}catch(e){throw Error('Note trả về dữ liệu không hợp lệ.')}
}

function mbTxId(tx){
  const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,'MB:'+tx.ref);
  return 4000000000000000+bytes.slice(0,6).reduce((n,b)=>n*256+(b&255),0);
}
function writeMB(tx,code,repair,check){
  const id=mbTxId(tx);
  const desc='MB · '+(tx.memo||'Chuyển tiền');
  const row={id,fin:1,k:'tx',t:'out',amt:tx.amt,day:tx.day,ts:tx.ts,upd:Date.now(),desc,cat:guessCat(tx.memo,false),source:'mb'};
  const meta=mbRecipient(tx,code);
  if(meta)row.mb=meta;
  if(tx.recipientName)row.mbName=tx.recipientName;
  if(!/^4[0-9]{15}$/.test(String(id)))throw Error('Mã giao dịch không hợp lệ.');
  const url=MB_DB+code+'/'+String(id)+'.json';
  let status,expected=row;
  try {
    if(repair){
      if(!meta)return false;
      const res=UrlFetchApp.fetch(url,{headers:{'X-Firebase-ETag':'true'},muteHttpExceptions:true,followRedirects:false});
      if(res.getResponseCode()!==200)throw Error();
      const old=JSON.parse(res.getContentText());
      if(!old||old.del||old.source!=='mb'||(old.mb&&(old.mbName||!tx.recipientName))||old.amt!==tx.amt||old.t!=='out')return false;
      const headers=res.getHeaders(), tag=headers.ETag||headers.Etag||headers.etag;
      if(!tag)throw Error();
      if(!old.mb)old.mb=meta;
      if(tx.recipientName)old.mbName=tx.recipientName;
      old.upd=Math.max(Date.now(),(old.upd||0)+1);expected=old;
      if(!old.mbAuto&&!old.mbAI&&(old.desc!==meta.original||old.cat!==meta.cat))old.mbManual=true;
      status=UrlFetchApp.fetch(url,{method:'put',contentType:'application/json',headers:{'if-match':tag},
        payload:JSON.stringify(old),muteHttpExceptions:true,followRedirects:false}).getResponseCode();
    }else status=UrlFetchApp.fetch(url,{method:'put',contentType:'application/json',
      headers:{'if-match':'null_etag'},payload:JSON.stringify(row),muteHttpExceptions:true,followRedirects:false}).getResponseCode();
  } catch(e){throw Error('Không kết nối được với Note.');}
  if(status!==200&&status!==412)throw Error('Note từ chối ghi, HTTP '+status);
  if(status===200||check){
    const saved=readMBResult(url+'?print=pretty');
    if(!saved)throw Error('HTTP '+status+' nhưng đọc lại không thấy khoản MB. Dừng nhập.');
    if(saved.del&&status===412){if(check)check.deleted++;return false}
    if(saved.source!=='mb'||saved.k!=='tx'||!saved.fin||Number(saved.id)!==id)
      throw Error('Bản ghi không đúng định dạng MB. Dừng nhập.');
    if(status===200&&(saved.amt!==expected.amt||saved.day!==expected.day||saved.ts!==expected.ts))
      throw Error('Giao dịch đọc lại không khớp. Dừng nhập.');
    if(check)check.keys.push(String(id));
  }
  return status===200;
}

function scanMB(preview,repair){
  const {account,code,p}=mbConfig(), now=Date.now(), start=Number(p.getProperty('MB_START'));
  if(!preview&&!repair&&!start)throw Error('Chạy batMB trước.');
  const recon=p.getProperty('MB_RECON_FROM')===String(MB_FROM_DEC);
  const since=(preview||repair)?now-7*86400000:Math.max(start,recon?Math.max(MB_FROM_DEC,now-3600000):0,(Number(p.getProperty('MB_LAST'))||start)-600000);
  const query='from:'+MB_FROM+' after:'+Math.floor(since/1000);
  let found=0,added=0,skipped=0;
  const seen=new Set();
  for(let offset=0;;offset+=30){
    const threads=GmailApp.search(query,offset,30);
    for(const thread of threads)for(const msg of thread.getMessages()){
      if(msg.getDate().getTime()<since)continue;
      if(!verifiedMB(msg)){skipped++;continue}
      const tx=parseMB(msg.getBody(),account);
      if(!tx||tx.ts>now){skipped++;continue}
      if(seen.has(tx.ref)||(!preview&&!repair&&!recon&&tx.ts<start))continue;
      seen.add(tx.ref);found++;
      if(preview)console.log(tx.day+' | '+tx.amt+' VND');
      else if(writeMB(tx,code,repair))added++;
    }
    if(threads.length<30)break;
  }
  if(!preview&&!repair)p.setProperty('MB_LAST',String(now));
  console.log('Hợp lệ: '+found+' | Đã thêm: '+added+' | Không khớp: '+skipped);
  return found;
}

// Chỉ bổ sung thông tin cho giao dịch đã nhập, không tạo khoản chi mới.
function boSungMB(){return scanMB(false,true)}
// Chỉ đọc danh sách khóa. Không ghi dữ liệu hay thay đổi lịch đồng bộ.
function kiemTraMB(){
  const {code}=mbConfig();
  const hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,code)
    .slice(0,5).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
  console.log('Dấu kiểm tra mã Note: '+hash);
  let count,mb;
  try{
    const r=UrlFetchApp.fetch(MB_DB+code+'.json?shallow=true',{muteHttpExceptions:true,followRedirects:false});
    if(r.getResponseCode()!==200)throw Error();
    const keys=Object.keys(JSON.parse(r.getContentText())||{});
    count=keys.length;
    mb=keys.filter(k=>/^4\d{15}$/.test(k)).length;
  }catch(e){throw Error('Không đọc được danh sách khóa của Note. Kiểm tra kết nối.')}
  console.log('Tổng số mục: '+count+' | Khóa MB (kể cả đã xóa): '+mb);
  if(count===mb)console.log('Chưa thấy dữ liệu khác của Note. Kiểm tra NOTE_CODE trước khi nhập thêm.');
}

// Nhập một lần, không thay đổi lịch hoặc mốc đồng bộ tự động.
function nhap5MB(){
  const {account,code}=mbConfig(), now=Date.now();
  const lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try{
    const seen=new Set(), rows=[];
    for(let offset=0;;offset+=15){
      const threads=GmailApp.search('from:'+MB_FROM,offset,15);
      for(const thread of threads){
        for(const msg of thread.getMessages()){
          if(!verifiedMB(msg))continue;
          const tx=parseMB(msg.getBody(),account);
          if(!tx||tx.ts>now||seen.has(tx.ref))continue;
          seen.add(tx.ref);
          rows.push(tx);
        }
      }
      rows.sort((a,b)=>b.ts-a.ts||b.ref.localeCompare(a.ref));
      if(threads.length<15)break;
      // Chừa khoảng đệm cho thư đến trễ và giao dịch sát giờ nhau.
      if(rows.length>=5&&threads[threads.length-1].getLastMessageDate().getTime()<rows[4].ts-86400000)break;
    }
    let added=0;
    const check={keys:[],deleted:0};
    for(const tx of rows.slice(0,5)){
      const fresh=writeMB(tx,code,false,check);
      if(fresh)added++;
      console.log(Utilities.formatDate(new Date(tx.ts),'Asia/Ho_Chi_Minh','dd/MM/yyyy HH:mm:ss')+
        ' | -'+tx.amt+' VND | '+(fresh?'Đã thêm':'Đã có hoặc đã xóa'));
    }
    const keys=readMBResult(MB_DB+code+'.json?shallow=true&print=pretty')||{};
    const count=check.keys.filter(k=>Object.prototype.hasOwnProperty.call(keys,k)).length;
    if(count!==check.keys.length)throw Error('Đọc từng khoản thành công nhưng danh sách Note chỉ có '+count+'/'+check.keys.length+'.');
    console.log('Đã xác minh trong Note: '+count+' | Thêm mới: '+added+' | Đã xóa: '+check.deleted+' | Tổng số mục: '+Object.keys(keys).length);
  }finally{lock.releaseLock()}
}

function thuMB(){return scanMB(true)}
// Ngày nhận thư theo giờ Việt Nam. Chỉ bật khi người dùng chạy batDoiSoatMB.
const MB_DAY_MS=86400000;
const MB_FROM_DEC=Date.parse('2026-12-01T00:00:00+07:00');
function mbMidnight(ms){
  return Math.floor((ms+25200000)/MB_DAY_MS)*MB_DAY_MS-25200000;
}

function doiSoatNgayMB(){
  const {account,code,p}=mbConfig();
  if(p.getProperty('MB_RECON_FROM')!==String(MB_FROM_DEC))return;
  const now=Date.now(), today=mbMidnight(now);
  if(Number(p.getProperty('MB_RECON_DONE'))===today)return;
  const day=Number(p.getProperty('MB_RECON_DAY'))||today;
  if(day<MB_FROM_DEC||day>today)throw Error('Mốc đối soát không hợp lệ. Chạy lại batDoiSoatMB.');
  const end=day+MB_DAY_MS, offset=Number(p.getProperty('MB_RECON_OFFSET'))||0;
  const date=new Date(day+25200000).toISOString().slice(0,10);
  const query='from:'+MB_FROM+' after:'+(day/1000-1)+' before:'+end/1000;
  console.log('Đối soát thư ngày '+date+' | Bắt đầu từ nhóm '+(offset+1));
  const threads=GmailApp.search(query,offset,10);
  const keys=threads.length?(readMBResult(MB_DB+code+'.json?shallow=true')||{}):{};
  const names=p.getProperty('MB_NAMES')==='1';
  let found=0,added=0,skipped=0,unverified=0,named=0;
  const seen=new Set();
  for(const thread of threads){
    for(const msg of thread.getMessages()){
      const received=msg.getDate().getTime();
      if(received<day||received>=end)continue;
      if(!verifiedMB(msg)){unverified++;continue}
      const tx=parseMB(msg.getBody(),account);
      if(!tx||tx.ts>now){skipped++;continue}
      if(seen.has(tx.ref))continue;
      seen.add(tx.ref);found++;
      if(Object.prototype.hasOwnProperty.call(keys,mbTxId(tx))){
        if(names&&tx.recipientName&&writeMB(tx,code,true))named++;
        continue;
      }
      if(writeMB(tx,code))added++;
    }
  }
  // Chỉ tiến đến trang hoặc ngày kế tiếp khi tất cả lần ghi đã được xác minh.
  if(threads.length===10){
    p.setProperties({MB_RECON_DAY:String(day),MB_RECON_OFFSET:String(offset+10)});
  }else if(day>MB_FROM_DEC){
    p.setProperties({MB_RECON_DAY:String(day-MB_DAY_MS),MB_RECON_OFFSET:'0'});
  }else{
    p.setProperties({MB_RECON_DONE:String(today),MB_RECON_DAY:'0',MB_RECON_OFFSET:'0'});
    if(names)p.deleteProperty('MB_NAMES');
    console.log('Hoàn tất đối soát về ngày 01/12/2026.');
  }
  console.log(date+' | Hợp lệ: '+found+' | Bù mới: '+added+' | Bổ sung người nhận: '+named+' | Không khớp mẫu hoặc tài khoản: '+skipped+' | Chưa xác thực: '+unverified);
}

// Tiếp tục từ trang đã lưu. Giới hạn thời gian giữa các trang để tránh chạy quá lâu.
function tiepTucDoiSoatMB_(p,budget){
  if(p.getProperty('MB_RECON_FROM')!==String(MB_FROM_DEC))return;
  const deadline=Date.now()+budget;
  for(let i=0;i<20&&Date.now()<deadline;i++){
    if(Number(p.getProperty('MB_RECON_DONE'))===mbMidnight(Date.now()))return;
    doiSoatNgayMB();
  }
  const next=Number(p.getProperty('MB_RECON_DAY'));
  if(next)console.log('Đã lưu tiến độ. Lượt sau tiếp tục ngày '+new Date(next+25200000).toISOString().slice(0,10));
}

function capNhatNguoiNhanMB(){
  batDoiSoatMB(true);
}
function batDoiSoatMB(updateNames){
  const {p}=mbConfig();
  const lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try{
    const now=Date.now();
    if(now<MB_FROM_DEC)throw Error('Chưa đến 01/12/2026.');
    if(!p.getProperty('MB_START'))p.setProperty('MB_START',String(now));
    if(updateNames===true&&p.getProperty('MB_NAMES')!=='1'){
      p.setProperties({MB_NAMES:'1',MB_RECON_FROM:String(MB_FROM_DEC),MB_RECON_DAY:String(mbMidnight(now)),MB_RECON_OFFSET:'0',MB_RECON_DONE:'0'});
    }else if(p.getProperty('MB_RECON_FROM')!==String(MB_FROM_DEC)){
      p.setProperties({MB_RECON_FROM:String(MB_FROM_DEC),MB_RECON_DAY:String(mbMidnight(now)),MB_RECON_OFFSET:'0',MB_RECON_DONE:'0'});
    }else if(Number(p.getProperty('MB_RECON_DONE'))===mbMidnight(now)){
      console.log('Đã hoàn tất trước đó. Kiểm tra lại từ hôm nay.');
      p.setProperty('MB_RECON_DONE','0');
    }
    if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='dongBoMB')){
      ScriptApp.newTrigger('dongBoMB').timeBased().everyMinutes(5).create();
    }
    tiepTucDoiSoatMB_(p,90000);
  }finally{lock.releaseLock()}
}
function tatDoiSoatMB(){
  PropertiesService.getScriptProperties().deleteProperty('MB_RECON_FROM');
}

function dongBoMB(){
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return;
  try{
    const {p}=mbConfig();
    try{scanMB(false)}finally{tiepTucDoiSoatMB_(p,45000)}
  }finally{lock.releaseLock()}
}
function tatMB(){
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='dongBoMB').forEach(t=>ScriptApp.deleteTrigger(t));
}
function batMB(){
  const {p}=mbConfig();
  if(!thuMB())throw Error('Không tìm thấy giao dịch mẫu hợp lệ trong 7 ngày. Chưa bật.');
  tatMB();
  if(!p.getProperty('MB_START'))p.setProperty('MB_START',String(Date.now()));
  ScriptApp.newTrigger('dongBoMB').timeBased().everyMinutes(5).create();
}

// Cùng quy tắc phân loại với Note.
var FORDER=["date","hd","sk","di","gt","an","sam"];
var FR={
date:["hen ho","date","dating","di date","buoi hen","cap doi","couple","ve cap doi","chup anh couple","sinh nhat ny","valentine","ngay le tinh nhan","tinh nhan","ban gai","nguoi yeu","ny","em yeu","lang man","an toi lang man","cau hon","nhan cuoi","duyen"],
hd:["tien dien","dien","tien nuoc","nuoc sinh hoat","net","wifi","internet","tien nha","thue nha","tien phong","dien thoai","sim","gas","hoc phi","bao hiem","truyen hinh","phi dich vu","phi chung cu","rac"],
sk:["thuoc","kham","benh vien","gym","nha si","vitamin","xet nghiem","bac si","khau trang","massage","spa","yoga"],
di:["grab","gojek","xanh sm","xe","xang","gui xe","do xang","taxi","bus","buyt","ve may bay","ve tau","ve xe","rua xe","thay nhot","nhot","phi cau duong","sua xe","uber"],
gt:["phim","rap","game","karaoke","du lich","netflix","spotify","youtube","nhac","ve xem","bar","pub","club","cau ca","choi","picnic","khach san","homestay","tour"],
an:["pho","bun","banh","com","cafe","ca phe","coffee","tra sua","tra da","tra chanh","an sang","an trua","an toi","an vat","an","lau","nuong","bia","nhau","xoi","mien","mi","che","kem","nuoc ngot","nuoc mia","do an","bua","nha hang","buffet","tiec","hu tieu","chao","banh mi","my","quat","sua","tra","nuoc","sinh to","nuoc ep","bo","ga","heo","goi","pizza","burger","lac","sushi","kimbap","xien","tom","muc"],
sam:["mua","ao","quan ao","giay","dep","tui","shopee","lazada","tiki","sieu thi","tap hoa","do dung","my pham","son"]};
function norm(s){return " "+s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")+" "}
function guessCat(desc,inc){
  var s=" "+norm(desc).replace(/[^a-z0-9]+/g," ").trim()+" ";
  if(!inc&&FR.date.some(function(w){return s.indexOf(" "+w+" ")>-1}))return"date";
  if(inc){if(/ (luong|salary|job) /.test(s))return"luong";if(/ (thuong|bonus) /.test(s))return"thuong";return"thukhac"}
  var best="khac",top=0;
  FORDER.forEach(function(k){var n=0;FR[k].forEach(function(w){if(s.indexOf(" "+w+" ")>-1)n++});if(n>top){top=n;best=k}});
  return best;}
