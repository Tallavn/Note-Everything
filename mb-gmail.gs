// Note Everything | MB. Dùng trong dự án Apps Script riêng tư của chủ hộp thư.
// Script properties: NOTE_CODE (mã đồng bộ), MB_ACCOUNT (số tài khoản trích nợ).
function batMB(){return MB.start()}
function dongBoMB(){return MB.syncNow()}
function tatMB(){return MB.stop()}

const MB = (() => {
  const MB_FROM = '{from:mbebanking@mbbank.com.vn from:mbcard@mbbank.com.vn}';
  const MB_DB = 'https://note-everything-65971-default-rtdb.asia-southeast1.firebasedatabase.app/ghichu/';

  const beneficiary = text => {
    // Chỉ đọc phần thông tin chuyển khoản, không dò tên trong nội dung tự do.
    const block=(text.split(/Tài khoản trích nợ/i)[1]||'').split(/Nội dung chuyển tiền|Cách thức lệnh|Tình trạng/i)[0];
    const labels=/(?:tên\s+)?(?:chủ\s+)?(?:tài khoản|số tài khoản|số thẻ|số TK|TK|ngân hàng|người|đơn vị|khách hàng)\s+(?:người\s+)?(?:thụ hưởng|nhận(?: tiền)?|hưởng)|số tiền giao dịch|phí giao dịch/gi;
    const entries=Array.from(block.matchAll(labels));
    let name='',number='';
    for(let i=0;i<entries.length;i++){
      const e=entries[i],label=e[0],raw=block.slice(e.index+label.length,entries[i+1]?entries[i+1].index:block.length)
        .replace(/^\s*[:：]?\s*/,'').replace(/\s*\(VND\)\s*$/i,'').trim();
      if(!raw||raw.length>250||/ngân hàng|số tiền giao dịch|phí giao dịch/i.test(label))continue;
      const digits=raw.match(/(?:^|\s|[-:(])(\d{5,24})(?=$|\s|[)–-])/);
      if(digits&&!number)number=digits[1];
      const value=raw.replace(/^(.+?)\s*[-–]\s*\d{5,24}(?:\s.*)?$/,'$1').replace(/^(.+)\s*[-–—]\s*(?=[A-Za-z0-9*]{6,32}$)(?=.*(?:[Xx]{3,}|\*{2,})|(?:.*\d){4})[A-Za-z0-9*]+$/,'$1').replace(/\b\d{5,24}\b/g,' ').replace(/^[\s:()–-]+|[\s:()–-]+$/g,'').trim();
      if(!value||value.length>100||!/[a-zÀ-ỹ]/i.test(value)||/[@<>*]|(?:\d[\s.-]*){5}|https?:|ngân hàng/i.test(value))continue;
      if(/^(tên|người|đơn vị|khách hàng)/i.test(label)||(!name&&digits&&/[-–]/.test(raw)))name=value;
    }
    return {recipient:number,recipientName:name};
  }

  function hasOwner(value){
    // So khớp từng nhóm 10 chữ cái, không ghi tên chủ tài khoản vào mã công khai.
    const text=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z]/g,'');
    let key=0;
    for(let i=0;i<text.length;i++){
      key=(key%7625597484987)*27+text.charCodeAt(i)-96;
      if(key===34754785851306)return true;
    }
    return false;
  }

  const parseMB = (html, account, card) => {
    const text = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
      .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;|&#xa0;/gi,' ')
      .replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCharCode(parseInt(n.replace(/^x/i,''),/^x/i.test(n)?16:10)))
      .replace(/&amp;/gi,'&').normalize('NFC').replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim();
    const get = re => (text.match(re)||[])[1]||'';
    if(card){
      if((text.match(/Giao dịch gần nhất/gi)||[]).length!==1)return;
      const m=text.match(/Thông tin thẻ\s*:?\s*(\d{6}\s*[.*…xX]+\s*\d{4})\s*Giao dịch gần nhất\s*:?\s*([+-])\s*(\d{1,3}(?:,\d{3})+|\d+)\s*VND\s*Ngày,\s*giờ giao dịch\s*:?\s*(\d{4}-\d\d-\d\d)\s+(\d\d:\d\d:\d\d)\s*Nội dung\s*:?\s*(.+?)(?=\s*Nếu không thực hiện giao dịch|$)/i);
      if(!m)return;
      const amt=Number(m[3].replace(/,/g,'')),day=m[4],local=day+'T'+m[5],ts=Date.parse(local+'+07:00');
      if(!Number.isSafeInteger(amt)||amt<=0||!Number.isFinite(ts)||new Date(ts+25200000).toISOString().slice(0,19)!==local)return;
      const ref=['card',m[1].replace(/\D/g,''),local,m[2],amt,m[6]].join('|');
      const memo=m[6].replace(/\d{7,}/g,'…').replace(/[<>]/g,'').trim().slice(0,120);
      return {ref,ts,day,amt,memo,incoming:m[2]==='+',card:true};
    }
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
    const rawMemo=get(/Nội dung chuyển tiền\s*:?\s*(.*?)\s*Cách thức lệnh/i)
      .replace(/\d{7,}/g,'…').replace(/[<>]/g,'').trim();
    const memo=hasOwner(rawMemo)?'':rawMemo.slice(0,120);
    const {recipient,recipientName}=beneficiary(text);
    return {ref,ts,day,amt,memo,recipient,recipientName};
  }

  const verifiedMB = (msg) => {
    if(!/^(?:[^<>]*<(?:mbebanking|mbcard)@mbbank\.com\.vn>|(?:mbebanking|mbcard)@mbbank\.com\.vn)$/i.test(msg.getFrom().trim()))return false;
    const headers=msg.getRawContent().split(/\r?\n\r?\n/,1)[0].replace(/\r?\n[ \t]+/g,' ');
    const auth=(headers.match(/^Authentication-Results:\s*mx\.google\.com;[^\r\n]*/im)||[])[0]||'';
    return /\bdmarc=pass\b[^;]*\bheader\.from=mbbank\.com\.vn(?=[;\s]|$)/i.test(auth);
  }

  const mbConfig = () => {
    const p=PropertiesService.getScriptProperties(), account=p.getProperty('MB_ACCOUNT')||'', code=p.getProperty('NOTE_CODE')||'';
    if(!/^\d{5,24}$/.test(account)||!/^[a-zA-Z0-9_-]{8,}$/.test(code))throw Error('Kiểm tra MB_ACCOUNT và NOTE_CODE trong Script Properties.');
    return {account,code,p};
  }

  const mbRecipient = (tx,code) => {
    if(!tx.recipient)return tx.recipientName?{original:'MB · '+(tx.memo||'Chuyển tiền'),cat:guessCat(tx.memo,false),amt:tx.amt}:null;
    const bytes=Utilities.computeHmacSha256Signature('mb-rule:'+tx.recipient+':'+tx.amt,code);
    const key=5000000000000000+bytes.slice(0,6).reduce((n,b)=>n*256+(b&255),0);
    return {key,tail:tx.recipient.slice(-4),amt:tx.amt,original:'MB · '+(tx.memo||'Chuyển tiền'),cat:guessCat(tx.memo,false)};
  }

  const readMBResult = (url) => {
    let res;
    try{
      res=UrlFetchApp.fetch(url,{method:'get',muteHttpExceptions:true,followRedirects:false});
    }catch(e){throw Error('Không kết nối được khi đọc lại Note.')}
    if(res.getResponseCode()!==200)throw Error('Đọc lại Note thất bại, HTTP '+res.getResponseCode());
    try{return JSON.parse(res.getContentText())}catch(e){throw Error('Note trả về dữ liệu không hợp lệ.')}
  }

  const mbTxId = (tx) => {
    const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,'MB:'+tx.ref);
    return 4000000000000000+bytes.slice(0,6).reduce((n,b)=>n*256+(b&255),0);
  }
  const writeMB = (tx,code,repair) => {
    const id=mbTxId(tx);
    const desc='MB · '+(tx.memo||'Chuyển tiền');
    const row={id,fin:1,k:'tx',t:tx.incoming?'in':'out',amt:tx.amt,day:tx.day,ts:tx.ts,upd:Date.now(),desc,cat:tx.incoming?'thukhac':guessCat(tx.memo,false),source:'mb'};
    if(tx.card)row.mbCard=true;
    else{
      const parts=[tx.recipientName,tx.memo].filter(Boolean);
      if(parts.length)row.note=Array.from(new Set(parts)).join('\n');
    }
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
        if(!old||old.del||old.source!=='mb'||(old.mb&&(old.mb.key||!meta.key)&&(old.mbName||!tx.recipientName))||old.amt!==tx.amt||old.t!=='out')return false;
        const headers=res.getHeaders(), tag=headers.ETag||headers.Etag||headers.etag;
        if(!tag)throw Error();
        if(!old.mb||(!old.mb.key&&meta.key))old.mb=meta;
        if(tx.recipientName)old.mbName=tx.recipientName;
        old.upd=Math.max(Date.now(),(old.upd||0)+1);expected=old;
        if(!old.mbAuto&&!old.mbAI&&(old.desc!==meta.original||old.cat!==meta.cat))old.mbManual=true;
        status=UrlFetchApp.fetch(url,{method:'put',contentType:'application/json',headers:{'if-match':tag},
          payload:JSON.stringify(old),muteHttpExceptions:true,followRedirects:false}).getResponseCode();
      }else status=UrlFetchApp.fetch(url,{method:'put',contentType:'application/json',
        headers:{'if-match':'null_etag'},payload:JSON.stringify(row),muteHttpExceptions:true,followRedirects:false}).getResponseCode();
    } catch(e){throw Error('Không kết nối được với Note.');}
    if(status!==200&&status!==412)throw Error('Note từ chối ghi, HTTP '+status);
    if(status===200){
      const saved=readMBResult(url+'?print=pretty');
      if(!saved)throw Error('HTTP '+status+' nhưng đọc lại không thấy khoản MB. Dừng nhập.');
      if(saved.source!=='mb'||saved.k!=='tx'||!saved.fin||Number(saved.id)!==id)
        throw Error('Bản ghi không đúng định dạng MB. Dừng nhập.');
      if(status===200&&(saved.amt!==expected.amt||saved.day!==expected.day||saved.ts!==expected.ts||saved.mbName!==expected.mbName))
        throw Error('Giao dịch đọc lại không khớp. Dừng nhập.');
    }
    return status===200;
  }

  const scanMB = () => {
    const {account,code,p}=mbConfig(), now=Date.now(), start=Number(p.getProperty('MB_START'));
    if(!start)throw Error('Chạy batMB trước.');
    const recon=p.getProperty('MB_RECON_FROM')===String(MB_FROM_DEC);
    const since=Math.max(start,recon?Math.max(MB_FROM_DEC,now-3600000):0,(Number(p.getProperty('MB_LAST'))||start)-600000);
    const query=MB_FROM+' after:'+Math.floor(since/1000);
    let found=0,added=0,skipped=0;
    const seen=new Set();
    for(let offset=0;;offset+=30){
      const threads=GmailApp.search(query,offset,30);
      for(const thread of threads)for(const msg of thread.getMessages()){
        if(msg.getDate().getTime()<since)continue;
        if(!verifiedMB(msg)){skipped++;continue}
        const tx=parseMB(msg.getBody(),account,/(?:^|<)mbcard@/i.test(msg.getFrom().trim()));
        if(!tx||tx.ts>now){skipped++;continue}
        if(seen.has(tx.ref)||(!recon&&tx.ts<start))continue;
        seen.add(tx.ref);found++;
        if(writeMB(tx,code))added++;
      }
      if(threads.length<30)break;
    }
    p.setProperty('MB_LAST',String(now));
    console.log('Hợp lệ: '+found+' | Đã thêm: '+added+' | Không khớp: '+skipped);
    return found;
  }

  const MB_DAY_MS=86400000;
  const MB_FROM_DEC=Date.parse('2026-12-01T00:00:00+07:00');
  const mbMidnight = (ms) => {
    return Math.floor((ms+25200000)/MB_DAY_MS)*MB_DAY_MS-25200000;
  }

  const doiSoatNgayMB = () => {
    const {account,code,p}=mbConfig();
    if(p.getProperty('MB_RECON_FROM')!==String(MB_FROM_DEC))return;
    const now=Date.now(), today=mbMidnight(now);
    if(Number(p.getProperty('MB_RECON_DONE'))===today)return;
    const day=Number(p.getProperty('MB_RECON_DAY'))||today;
    if(day<MB_FROM_DEC||day>today)throw Error('Mốc đối soát không hợp lệ. Chạy lại batMB.');
    const end=day+MB_DAY_MS, offset=Number(p.getProperty('MB_RECON_OFFSET'))||0;
    const date=new Date(day+25200000).toISOString().slice(0,10);
    const query=MB_FROM+' after:'+(day/1000-1)+' before:'+end/1000;
    console.log('Đối soát thư ngày '+date+' | Bắt đầu từ nhóm '+(offset+1));
    const threads=GmailApp.search(query,offset,10);
    const keys=threads.length?(readMBResult(MB_DB+code+'.json?shallow=true')||{}):{};
    const names=p.getProperty('MB_NAMES')==='1';
    let found=0,added=0,skipped=0,unverified=0,named=0,missing=0;
    const seen=new Set();
    for(const thread of threads){
      for(const msg of thread.getMessages()){
        const received=msg.getDate().getTime();
        if(received<day||received>=end)continue;
        if(!verifiedMB(msg)){unverified++;continue}
        const tx=parseMB(msg.getBody(),account,/(?:^|<)mbcard@/i.test(msg.getFrom().trim()));
        if(!tx||tx.ts>now){skipped++;continue}
        if(seen.has(tx.ref))continue;
        seen.add(tx.ref);found++;
        if(!tx.card&&!tx.recipientName)missing++;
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
    console.log(date+' | Hợp lệ: '+found+' | Bù mới: '+added+' | Bổ sung người nhận: '+named+' | Thư chưa tách được tên: '+missing+' | Không khớp mẫu hoặc tài khoản: '+skipped+' | Chưa xác thực: '+unverified);
  }

  // Tiếp tục từ trang đã lưu. Giới hạn thời gian giữa các trang để tránh chạy quá lâu.
  const tiepTucDoiSoatMB_ = (p,budget) => {
    if(p.getProperty('MB_RECON_FROM')!==String(MB_FROM_DEC))return;
    const deadline=Date.now()+budget;
    for(let i=0;i<20&&Date.now()<deadline;i++){
      if(Number(p.getProperty('MB_RECON_DONE'))===mbMidnight(Date.now()))return;
      doiSoatNgayMB();
    }
    const next=Number(p.getProperty('MB_RECON_DAY'));
    if(next)console.log('Đã lưu tiến độ. Lượt sau tiếp tục ngày '+new Date(next+25200000).toISOString().slice(0,10));
  }

  const start = () => {
    const {p}=mbConfig();
    const lock=LockService.getScriptLock();
    lock.waitLock(15000);
    try{
      const now=Date.now();
      if(now<MB_FROM_DEC)throw Error('Chưa đến 01/12/2026.');
      if(!p.getProperty('MB_START'))p.setProperty('MB_START',String(now));
      if(p.getProperty('MB_NAME_FORMAT')!=='3'||p.getProperty('MB_NAMES')!=='1'||p.getProperty('MB_RECON_FROM')!==String(MB_FROM_DEC)){
        p.setProperties({MB_NAME_FORMAT:'3',MB_NAMES:'1',MB_RECON_FROM:String(MB_FROM_DEC),MB_RECON_DAY:String(mbMidnight(now)),MB_RECON_OFFSET:'0',MB_RECON_DONE:'0'});
      }
      if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='dongBoMB')){
        ScriptApp.newTrigger('dongBoMB').timeBased().everyMinutes(5).create();
      }
      tiepTucDoiSoatMB_(p,90000);
    }finally{lock.releaseLock()}
  }
  const syncNow = () => {
    const lock=LockService.getScriptLock();
    if(!lock.tryLock(1000))return;
    try{
      const {p}=mbConfig();
      // Lịch đang chạy tự quét lại thư thẻ một lần khi nâng cấp từ bản 2.
      if(p.getProperty('MB_NAME_FORMAT')==='2'&&p.getProperty('MB_RECON_FROM')===String(MB_FROM_DEC)){
        p.setProperties({MB_NAME_FORMAT:'3',MB_RECON_DAY:String(mbMidnight(Date.now())),MB_RECON_OFFSET:'0',MB_RECON_DONE:'0'});
      }
      try{scanMB()}finally{tiepTucDoiSoatMB_(p,45000)}
    }finally{lock.releaseLock()}
  }
  const stop = () => {
    ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='dongBoMB').forEach(t=>ScriptApp.deleteTrigger(t));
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
  const norm = (s) => {return " "+s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")+" "}
  const guessCat = (desc,inc) => {
    var s=" "+norm(desc).replace(/[^a-z0-9]+/g," ").trim()+" ";
    if(!inc&&FR.date.some(function(w){return s.indexOf(" "+w+" ")>-1}))return"date";
    if(inc){if(/ (luong|salary|job) /.test(s))return"luong";if(/ (thuong|bonus) /.test(s))return"thuong";return"thukhac"}
    var best="khac",top=0;
    FORDER.forEach(function(k){var n=0;FR[k].forEach(function(w){if(s.indexOf(" "+w+" ")>-1)n++});if(n>top){top=n;best=k}});
    return best;}
  return {start,syncNow,stop};
})();
