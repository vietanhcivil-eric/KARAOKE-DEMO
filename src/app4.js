/* ===== hỏi ý trước khi dùng micro lần đầu ===== */
const MIC=!!navigator.mediaDevices?.getUserMedia;
function askMic(k,h,t,go){if(ls.g(k,0))return go();$('mh').textContent=h;$('mt').innerHTML=t.map(x=>`<li>${x}</li>`).join('');$('mg').onclick=()=>{ls.s(k,1);$('dmi').close();go()};$('dmi').showModal()}

/* ===== tìm bằng giọng nói =====
   Trình duyệt tự nhận dạng, app chỉ nhận chữ. iPhone (iOS 27) có lỗi: ngắt ngang một lần nghe thì các lần sau bị điếc,
   nên trên iPhone không ngắt, chỉ bỏ qua kết quả; hỏng hai lần thì chuyển sang nút micro của bàn phím. */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let ear=null,miss=0;
const spoken=t=>String(t).replace(/[.,!?…]+/g,' ').replace(/\s+/g,' ').trim().replace(/^(?:(?:hãy|cho tôi|cho mình|tôi muốn|mình muốn)\s+)*(?:tìm kiếm|tìm|mở|hát|bật|phát|nghe)\s+(?:bài hát|bài|ca khúc)\s+(?=\S)/i,'').replace(/^(?:(?:hãy|cho tôi|cho mình|tôi muốn|mình muốn)\s+)*tìm(?: kiếm)?\s+(?=\S+\s+\S)/i,'');
function typeIt(){$('s').focus();say('Bấm hình micro trên bàn phím rồi đọc tên bài')}
function earUI(on){$('vs').classList.toggle('on',on);$('vs').setAttribute('aria-pressed',on);$('s').placeholder=on?'Đang nghe, mời nói tên bài…':'Tên bài, ca sĩ, hoặc dán link YouTube'}
function listen(){let r;try{r=new SR}catch{return typeIt()}const me=ear={r};let got='',err='';r.lang='vi-VN';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
 const fill=()=>{$('s').value=spoken(got);$('s').oninput()};
 r.onresult=e=>{if(ear!==me)return;got=[...e.results].map(x=>x[0].transcript).join(' ');fill()};
 r.onerror=e=>{err=e.error};
 r.onend=()=>{clearTimeout(me.w);if(ear!==me)return;ear=null;earUI(false);if(got){miss=0;fill();return}miss++;
  say(err==='not-allowed'?'Trình duyệt chưa cho dùng micro. Vào cài đặt trang để cho phép.':err==='network'?'Nhận dạng giọng nói cần có mạng. Kiểm tra mạng rồi thử lại.':IOS||AND?'Chưa nghe được. Chạm ô tìm rồi bấm hình micro trên bàn phím để đọc.':'Chưa nghe rõ. Bấm micro rồi nói lại tên bài.')};
 me.w=setTimeout(()=>{if(ear===me&&!got)r.onend()},12000);
 try{r.start();earUI(true)}catch{ear=null;typeIt()}}
$('vs').hidden=TV||!(SR||IOS||AND);
$('vs').onclick=()=>{if(rec||arming||zr)return say('Đang thu âm. Dừng thu rồi hãy tìm bằng giọng nói.');
 if(ear){const r=ear.r;clearTimeout(ear.w);ear=null;earUI(false);if(!IOS)try{r.abort()}catch{}return}
 if(!SR||miss>1&&(IOS||AND))return typeIt();
 askMic('vok','Tìm bài bằng giọng nói',['Bấm micro, nói tên bài hoặc tên ca sĩ. App chỉ nhận phần chữ, không lưu tiếng nói.','Việc nghe ra chữ do trình duyệt làm. Tiếng nói có thể được gửi tới máy chủ của hãng làm trình duyệt, như Google hoặc Apple.','Nên nói lúc nhạc đang dừng để máy nghe rõ.'],listen)};

/* ===== thu âm: chỉ thu qua micro, chỉ lưu trên máy này ===== */
const DBN='bttk-thu',LONG=20*60;let dbp;
const db=()=>dbp||(dbp=new Promise((ok,no)=>{const q=indexedDB.open(DBN,1);q.onupgradeneeded=()=>{q.result.createObjectStore('m',{keyPath:'id'});q.result.createObjectStore('b')};q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}).catch(e=>{dbp=null;throw e}));
/* m: thông tin bản thu, b: phần tiếng. Tách ra để mở danh sách không phải nạp hết tiếng */
async function tx(w,f){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(['m','b'],w?'readwrite':'readonly'),q=f(t.objectStore('m'),t.objectStore('b'));t.oncomplete=()=>ok(q?.result);t.onabort=t.onerror=()=>no(t.error)})}
let rec=null,arming=false,takes=[],mem=new Map;
const mb=n=>(n/1048576).toFixed(1).replace('.',',')+' MB';
async function loadTakes(){try{takes=await tx(0,m=>m.getAll())||[]}catch{takes=[]}takes=[...takes,...[...mem.values()].filter(x=>x.lost).map(x=>x.m)].sort((a,b)=>b.at-a.at);$('rc').textContent=takes.length?`(${takes.length})`:''}
async function armRec(){if(rec||arming)return;arming=true;let s;
 try{s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
 catch(e){arming=false;return say(e.name==='NotAllowedError'?'Trình duyệt chưa cho dùng micro. Vào cài đặt trang để cho phép.':e.name==='NotFoundError'?'Máy này không có micro.':'Không mở được micro. Đóng ứng dụng khác đang dùng micro rồi thử lại.')}
 const type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))||'';let mr;
 try{mr=new MediaRecorder(s,{...(type&&{mimeType:type}),audioBitsPerSecond:128000})}catch{arming=false;s.getTracks().forEach(t=>t.stop());return say('Trình duyệt này không thu âm được.')}
 const n=nowS(),me=rec={mr,s,parts:[],at:Date.now(),vid:n.id||'',p:n.p||whose(),title:n.title||'',peak:0};arming=false;
 try{const C=window.AudioContext||window.webkitAudioContext,c=me.ctx=new C,a=me.an=c.createAnalyser();a.fftSize=16384;c.createMediaStreamSource(s).connect(a);c.resume?.().catch(()=>{})}catch{}
 mr.ondataavailable=e=>{if(e.data.size)me.parts.push(e.data)};mr.onerror=()=>stopRec('Máy dừng thu giữa chừng.');mr.onstop=()=>keepRec(me);
 s.getAudioTracks()[0].onended=()=>stopRec('Micro bị ngắt.');
 try{mr.start(1000)}catch{rec=null;drop4(me);return say('Không bắt đầu thu được. Thử lại, hoặc mở trang này bằng Safari hay Chrome.')}
 lock();recUI()}
function drop4(r){r.s.getTracks().forEach(t=>{t.onended=null;t.stop()});r.ctx?.close?.().catch(()=>{})}
function stopRec(why=''){const r=rec;if(!r)return;rec=null;r.why=why;r.dur=Math.round((Date.now()-r.at)/1000);recUI();try{r.mr.state==='inactive'?keepRec(r):r.mr.stop()}catch{keepRec(r)}}
/* lưu một bản thu; hết chỗ thì giữ tạm trong bộ nhớ để người dùng còn kịp gửi ra ngoài */
async function store(m,b){m.size=b.size;let ok=true;try{const buf=await new Response(b).arrayBuffer();await tx(1,(M,B)=>{M.put(m);B.put(buf,m.id)})}catch{ok=false;mem.set(m.id,{m:{...m,lost:1},b,lost:1})}await loadTakes();if($('dth').open)drawTakes();return ok}
async function keepRec(r){if(r.done)return;if(rec===r){rec=null;r.dur=Math.round((Date.now()-r.at)/1000);recUI()}r.done=1;const heard=r.ctx?.state==='running'&&r.dur>2?r.peak>.012:true;drop4(r);
 const type=(r.mr.mimeType||r.parts[0]?.type||'audio/mp4').split(';')[0],b=new Blob(r.parts,{type});if(b.size<200)return say('Chưa thu được tiếng nào. Thử lại, hoặc mở trang này bằng Safari hay Chrome.');
 const m={id:Date.now().toString(36)+rid(),vid:r.vid,who:name(r.p)||'',title:r.title||'Hát không nhạc',at:r.at,dur:r.dur,size:b.size,type};const ok=await store(m,b);
 say(!ok?'Máy hết chỗ nên chưa lưu được bản thu. Mở Bản thu và bấm Gửi hoặc lưu ngay, đóng app là mất.':!heard?'Đã lưu nhưng gần như không có tiếng. Kiểm tra micro rồi thu lại.':(r.why?r.why+' ':'')+'Đã lưu bản thu trên máy này')}
function recUI(){const on=!!rec;document.body.classList.toggle('rec',on);$('rb').innerHTML=`<i></i><span>${on?'Dừng thu':'Thu âm'}</span>`;$('rt').hidden=!on;if(on){$('rs').textContent='0:00';$('rv').style.width='0'}}
setInterval(()=>{const r=rec;if(!r)return;const t=(Date.now()-r.at)/1000;$('rs').textContent=mmss(t)||'0:00';
 if(r.an){const u=new Uint8Array(r.an.fftSize);r.an.getByteTimeDomainData(u);let v=0;for(const x of u)v=Math.max(v,Math.abs(x-128)/128);r.peak=Math.max(r.peak,v);$('rv').style.width=Math.min(100,Math.round(Math.sqrt(v)*100))+'%'}
 if(t>6&&!r.parts.length)return stopRec();if(t>LONG)return stopRec('Đã đủ 20 phút.');
 if(mode==='remote'&&!link.st)return;const n=nowS();if(!r.vid&&n.id){r.vid=n.id;r.title=n.title;r.p=n.p||r.p}else if(r.vid&&n.id!==r.vid)stopRec('Hết bài.')},200);
/* điện thoại khoá màn hình hay chuyển sang app khác thì micro bị ngắt: lưu ngay phần đã thu */
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(IOS||AND))stopRec('Bạn vừa rời app.')});addEventListener('pagehide',()=>stopRec());
$('rb').onclick=()=>{if(rec)return stopRec();if(ear)return say('Đang nghe tên bài, đợi một chút.');hush();
 askMic('rok','Thu âm giọng hát',['App thu mọi tiếng micro nghe được: giọng hát, tiếng nhạc trong phòng và người xung quanh.','Bản thu chỉ nằm trên máy này, không gửi đi đâu cho tới khi bạn tự gửi.','Thu hay nhất khi nhạc phát trên tivi hoặc loa, còn máy này để gần miệng. Nếu nhạc phát trên chính điện thoại này, tiếng nhạc có thể bị nhỏ đi.','Giữ màn hình sáng khi thu. Hết bài thì app tự dừng và lưu.'],armRec)};

let play4='';const au=$('au');function hush(){au.pause();if(au.src){URL.revokeObjectURL(au.src);au.removeAttribute('src')}play4='';$('dth').append(au);au.hidden=true}
async function sound(m){const c=mem.get(m.id);if(c)return c.b;const buf=await tx(0,(M,B)=>B.get(m.id));if(!buf)throw 0;return new Blob([buf],{type:m.type})}
const day=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return`${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`};
const fileOf=(m,b)=>new File([b],`${[m.title,m.who].filter(Boolean).join(' - ')} ${day(m.at).slice(0,10).replace(/\//g,'-')}`.replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,110)+(/mpeg/.test(m.type)?'.mp3':/wav/.test(m.type)?'.wav':/mp4/.test(m.type)?'.m4a':/ogg/.test(m.type)?'.ogg':'.webm'),{type:m.type});
function drawTakes(){hush();$('tl').innerHTML=takes.map(m=>`<li data-id="${m.id}"><p><b>${esc(m.title)}</b><small>${esc([m.who,day(m.at),mmss(m.dur),mb(m.size),m.kind==='x'&&'Bản trộn phòng thu',m.lost&&'CHƯA LƯU ĐƯỢC'].filter(Boolean).join(' · '))}</small></p><div><button data-r="play" class="go">Nghe</button><button data-r="out">Gửi hoặc lưu file</button>${m.kind==='v'?'<button data-r="mix">Trộn với nhạc</button>':m.kind||!$('zo')||$('zo').hidden?'':'<button data-r="clr">Làm rõ tiếng</button>'}<button data-r="del" class="del">Xoá</button></div></li>`).join('')||'<li class="nt">Chưa có bản thu nào. Chọn bài, bấm Thu âm rồi hát.</li>';$('ts').textContent=takes.length?`${takes.length} bản thu, ${mb(takes.reduce((a,m)=>a+m.size,0))} trên máy này.`:''}
$('rl').onclick=async()=>{await loadTakes();drawTakes();$('dth').showModal()};$('dth').addEventListener('close',hush);
$('tl').onclick=async e=>{const b=e.target.closest('[data-r]');if(!b)return;const li=b.closest('li'),m=takes.find(x=>x.id===li.dataset.id),k=b.dataset.r;if(!m)return;
 if(k==='del'){if(!b.dataset.y){b.dataset.y=1;b.textContent='Bấm lần nữa để xoá';setTimeout(()=>{if(b.isConnected){delete b.dataset.y;b.textContent='Xoá'}},4000);return}try{if(!m.lost)await tx(1,(M,B)=>{M.delete(m.id);B.delete(m.id)});mem.delete(m.id);await loadTakes();drawTakes();say('Đã xoá bản thu')}catch{say('Chưa xoá được. Thử lại.')}return}
 if(k==='mix'){$('dth').close();return openZ(m)}if(k==='clr')return clearer(m,b);
 if(k==='play'){if(rec)return say('Đang thu âm. Dừng thu rồi hãy nghe lại.');if(play4===m.id)return au.paused?au.play().catch(()=>{}):au.pause()}
 let s;try{s=await sound(m)}catch{return say('Không mở được bản thu này')}
 if(k==='play'){hush();play4=m.id;au.src=URL.createObjectURL(s);li.append(au);au.hidden=false;return au.play().catch(()=>{})}
 const f=fileOf(m,s);if((IOS||AND)&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(x){if(x.name==='NotAllowedError'){if(!mem.has(m.id))mem.set(m.id,{b:s});say('Đã sẵn sàng. Bấm Gửi hoặc lưu file lần nữa.')}}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)};
$('thu').hidden=TV||!MIC||typeof MediaRecorder==='undefined'||!window.indexedDB;recUI();loadTakes();
