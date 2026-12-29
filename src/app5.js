/* ===== phòng thu: nhạc nền lấy từ file của người hát, giọng thu thành đường riêng, rồi tự cân bằng và trộn =====
   Không dùng được với video YouTube: trình duyệt không cho lấy tiếng trong khung video và YouTube không cho tách tiếng. */
const SRT=44100,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,LAC=window.AudioContext||window.webkitAudioContext,db2=x=>Math.pow(10,x/20);
const TAP=`registerProcessor('tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}process(i){const c=i[0][0];if(c){if(!this.n)this.f=currentFrame;this.b.set(c,this.n);this.n+=c.length;if(this.n>=4096){this.port.postMessage({f:this.f,b:this.b},[this.b.buffer]);this.b=new Float32Array(4096);this.n=0}}return true}})`;
const Z={step:'a',src:null,beat:null,cut:'',tone:0,tempo:100,fx:'tra',eng:null,name:'',title:'',voice:null,lag:0,who:'',from:null,k:null};let zr=null,zp=null,zbusy=false;
/* kiểu giọng dựng sẵn. mau: ấm (-1) hay sáng (1); rev, echo: phần trăm; phong: loại vang; ms, fb: khoảng cách và độ dài tiếng nhại */
const FX={moc:{n:'Mộc',mau:0,phong:'nho',rev:0,echo:0,ms:250,fb:.3},tra:{n:'Phòng trà',mau:-1,phong:'nho',rev:18,echo:0,ms:280,fb:.3},bolero:{n:'Bolero',mau:-1,phong:'vua',rev:20,echo:15,ms:340,fb:.38},sang:{n:'Trong sáng',mau:1,phong:'vua',rev:15,echo:0,ms:250,fb:.3},vang:{n:'Vang karaoke',mau:0,phong:'vua',rev:24,echo:26,ms:240,fb:.48},san:{n:'Sân khấu lớn',mau:0,phong:'lon',rev:32,echo:8,ms:300,fb:.35}};
const EQ={'-1':[2.5,1.5,3000],0:[0,3,3200],1:[-1.5,5,4500]},PHONG={nho:[1.1,.012,3.6,5000],vua:[1.8,.022,3,6000],lon:[3,.035,2.6,5200]};
/* đáp ứng vang tự tạo bằng nhiễu tắt dần, không dùng mẫu của hãng nào */
function ir(c,k){const[t,pre,pw]=PHONG[k],R=c.sampleRate,n=R*t|0,b=c.createBuffer(1,n,R),x=b.getChannelData(0);for(let i=R*pre|0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,pw);return b}
/* chuỗi lọc giọng dùng chung cho nghe trực tiếp và cho bản lưu */
function strip(c,mau,room){const f=(t,q,g,Q)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=q;if(g!=null)b.gain.value=g;if(Q)b.Q.value=Q;return b},[lo,hi,hz]=room?[0,2.5,3200]:EQ[mau],a=[f('highpass',room?60:90),f('lowshelf',220,lo),f('peaking',330,-2,.9),f('peaking',hz,hi,.8)],k=c.createDynamicsCompressor();k.threshold.value=-22;k.knee.value=12;k.ratio.value=room?2:3;k.attack.value=.008;k.release.value=.18;a.push(k);a.forEach((x,i)=>i&&a[i-1].connect(x));return{in:a[0],out:k}}
const decode=async b=>{const a=await b.arrayBuffer(),c=new OAC(2,1,SRT);return new Promise((ok,no)=>{const p=c.decodeAudioData(a,ok,no);p?.then?.(ok,no)})};
const idle=()=>new Promise(r=>setTimeout(r,20));

/* Năng lượng trung bình từng khung 50 ms, bỏ phần ù trầm. Dùng để biết lúc nào có giọng và mỗi đường to cỡ nào */
function frames(chs,off=0,n=chs[0].length){const F=SRT*.05|0,o=new Float32Array(Math.ceil(n/F));for(const x of chs){let lp=0;for(let k=0;k<o.length;k++){let s=0,c=0;for(let i=k*F+off,e=Math.min(i+F,x.length);i<e;i++){if(i<0)continue;lp+=.028*(x[i]-lp);const h=x[i]-lp;s+=h*h;c++}o[k]+=c?s/c/chs.length:0}}return o}
/* mean: mức của phần có tiếng; on: khung nào có tiếng; gap: mức nền lúc nghỉ */
function level(f){const s=Float32Array.from(f).sort(),top=s[Math.floor(s.length*.92)]||0,cut=Math.max(top*.012,1e-8);let m=0,n=0;const on=f.map(x=>x>cut?(m+=x,n++,1):0);return{mean:n?m/n:0,on,n,cut}}
/* Làm sạch một đường giọng: bớt ù, thêm độ rõ, nén nhẹ cho câu to câu nhỏ đều nhau, hạ tiếng nền lúc nghỉ */
async function polish(chs,o={}){const L=chs[0].length,src=new OAC(1,L,SRT),b=src.createBuffer(chs.length,L,SRT);chs.forEach((c,i)=>b.copyToChannel(c,i));
 const lv=level(frames(chs)),pre=lv.mean?Math.min(40,db2(-20)/Math.sqrt(lv.mean)):1,s=src.createBufferSource(),g=src.createGain(),ch=strip(src,o.mau||0,o.room);
 s.buffer=b;g.gain.value=pre;s.connect(g);g.connect(ch.in);ch.out.connect(src.destination);s.start();const buf=await src.startRendering(),d=buf.getChannelData(0);
 if(!o.room){const F=SRT*.05|0,on=lv.on;let cur=1;for(let k=0;k<on.length;k++){let a=0;for(let j=-3;j<=4;j++)a|=on[k+j]||0;const to=a?1:.3,i0=k*F,i1=Math.min(i0+F,L);const st=(to-cur)/(i1-i0||1);for(let i=i0;i<i1;i++)d[i]*=cur+=st}}
 return{buf,d,heard:lv.n*.05,raw:lv.mean}}
/* Độ vang kiểu phòng nhỏ, làm sẵn một lần để kéo thanh chỉnh là nghe ngay */
async function room5(d,k){const c=new OAC(1,d.length,SRT),b=c.createBuffer(1,d.length,SRT);b.copyToChannel(d,0);
 const s=c.createBufferSource(),v=c.createConvolver(),h=c.createBiquadFilter(),l=c.createBiquadFilter();s.buffer=b;v.buffer=ir(c,k);h.type='highpass';h.frequency.value=250;l.type='lowpass';l.frequency.value=PHONG[k][3];s.connect(h);h.connect(v);v.connect(l);l.connect(c.destination);s.start();return c.startRendering()}
/* đổi tông, tốc độ file nhạc bằng Signalsmith Stretch (giấy phép MIT). len: chỉ làm một đoạn để nghe thử */
let sw;const stretchLib=()=>sw||(sw=new Promise((ok,no)=>{if(window.SignalsmithStretch)return ok();const s=document.createElement('script');s.src='signalsmith-stretch.js?v='+VER;s.onload=()=>ok();s.onerror=()=>{sw=null;no()};document.head.append(s)}));
async function retune(b,tone,tempo,from=0,len=0){if(!tone&&tempo===100&&!len)return b;await stretchLib();const rate=tempo/100,i0=from*b.sampleRate|0,i1=len?Math.min(b.length,i0+len*b.sampleRate):b.length,c=new OAC(2,Math.ceil((i1-i0)/rate),SRT),x=chans(b),n=await SignalsmithStretch(c,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});
 await n.addBuffers([x[0].slice(i0,i1),(x[1]||x[0]).slice(i0,i1)]);await n.schedule({output:0,active:true,input:0,rate,semitones:tone});n.connect(c.destination);return c.startRendering()}
const chans=b=>Array.from({length:Math.min(2,b.numberOfChannels)},(_,i)=>b.getChannelData(i));
/* Hệ số trộn. Tự động: giọng nhỉnh hơn nhạc 2 dB ở những chỗ đang hát, cả bài đưa về độ to vừa nghe */
function gains(){const k=Z.k,v=k.v0*db2(+$('z1').value),b=k.b0*db2(+$('z2').value),w=v*(+$('z3').value/100)*1.1,e=v*(+$('z5').value/100)*1.2,p=Math.sqrt(v*v*k.pv+b*b*k.pb)||1,m=Math.min(12,db2(-15.5)/p);return{v:v*m,b:b*m,w:w*m,e:e*m,D:Math.round(FX[Z.fx].ms*SRT/1000),fb:FX[Z.fx].fb,at:-Math.round((Z.lag+ +$('z4').value/1000)*SRT)}}
/* lấy sẵn mảng mẫu một lần cho cả lượt trộn: sau khi nghe thử, mỗi lần gọi getChannelData có thể là một bản chép mới */
const TAPS=[1,2,3,4,5],tracks=()=>({B:chans(Z.beat),d:Z.k.db.getChannelData(0),w:Z.k.wb.getChannelData(0),l:0,r:0});
/* trộn một đoạn. at: giọng dời đi bao nhiêu mẫu (âm là kéo sớm lên). Tiếng nhại chạy qua lại hai tai, trầm dần */
function blend(K,i0,n,g){const{B,d,w}=K,l=new Float32Array(n),r=new Float32Array(n),bl=B[0],br=B[1]||bl,S=397,N=d.length,G=TAPS.map(k=>g.e*Math.pow(g.fb,k-1));for(let i=0;i<n;i++){const t=i0+i,q=t-g.at;let a=0,x=0,y=0;if(q>=0&&q<N){a=d[q]*g.v;x=w[q]*g.w;if(q>=S)y=w[q-S]*g.w}
 if(g.e){let p=0,o=0;for(let k=0;k<5;k++){const j=q-g.D*(k+1);if(j<0)break;if(j>=N)continue;const z=d[j]*G[k];if(k&1){p+=z*.45;o+=z}else{p+=z;o+=z*.45}}x+=K.l+=.4*(p-K.l);y+=K.r+=.4*(o-K.r)}
 l[i]=(t<bl.length?bl[t]*g.b:0)+a+x;r[i]=(t<br.length?br[t]*g.b:0)+a+y}return[l,r]}
/* chặn đỉnh: nhìn trước một khối nên không bao giờ vỡ tiếng */
function limiter(){let cur=1,hold=null;const N=128,pk=(l,r,i)=>{let p=0;for(let j=i;j<i+N&&j<l.length;j++)p=Math.max(p,Math.abs(l[j]),Math.abs(r[j]));return p>.93?.93/p:1};
 return(l,r,nx)=>{for(let i=0;i<l.length;i+=N){const a=pk(l,r,i),b=i+N<l.length?pk(l,r,i+N):nx?pk(nx[0],nx[1],0):1,to=Math.min(a,b,cur*1.004+.0004),e=Math.min(i+N,l.length),s=(to-cur)/(e-i);for(let j=i;j<e;j++){cur+=s;l[j]*=cur;r[j]*=cur}cur=to}}}
const i16=f=>{const o=new Int16Array(f.length);for(let i=0;i<f.length;i++)o[i]=Math.max(-1,Math.min(1,f[i]))*32767;return o};
function mp3(total,make,tick,kbps=192){return new Promise((ok,no)=>{const w=new Worker('mp3-worker.js?v='+VER),C=1152*150;let i=0,cur=null,nx=null;const lim5=limiter(),get5=at=>at<total?make(at,Math.min(C,total-at)):null;const bad=e=>{w.terminate();no(e)};w.onerror=bad;
 const step=()=>{try{if(i>=total)return w.postMessage({end:1});cur=nx||get5(i);nx=get5(i+C);lim5(cur[0],cur[1],nx);const l=i16(cur[0]),r=i16(cur[1]);i+=C;tick(Math.min(1,i/total));w.postMessage({l,r},[l.buffer,r.buffer])}catch(e){bad(e)}};
 w.onmessage=({data:d})=>{if(d.done){w.terminate();ok(d.done)}else step()};w.postMessage({ch:2,rate:SRT,kbps});step()})}
function wav(d){const h=new DataView(new ArrayBuffer(44)),s=(o,t)=>[...t].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0))),n=d.length*2;s(0,'RIFF');h.setUint32(4,36+n,true);s(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,SRT,true);h.setUint32(28,SRT*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);s(36,'data');h.setUint32(40,n,true);return new Blob([h,i16(d)],{type:'audio/wav'})}

/* --- màn hình --- */
const lagMs=e=>Math.round(1000*Math.min(.4,(e.c.outputLatency||e.c.baseLatency||.012)+(+e.set.latency||.012)));
function zui(s){Z.step=s;for(const x of['a','r','m'])$('z_'+x).hidden=x!==s;$('zgo').disabled=!Z.src||zbusy;$('zn').textContent=Z.src?`${Z.name} (${mmss(Z.src.duration)})`:'Chưa chọn file nào.';$('zv').hidden=!Z.from;$('zgo').textContent=Z.from?'Trộn với nhạc này':'Bắt đầu thu';$('zh').hidden=$('zmic').hidden=!!Z.from;$('ztn').hidden=!Z.src||!!Z.from;
 if(s==='a'&&!Z.from)$('zfa').append($('zfx'));if(s==='m')$('zfm').append($('zfx'));if(s==='a')$('zha').append($('zhp'));if(s==='r')$('zhr').append($('zhp'));const e=!!Z.eng;$('zhp').hidden=!e;$('zlv').hidden=!e;$('zte').textContent=e?'Tắt mic':'Thử mic';$('zau').hidden=$('zi').options.length<2}
const ztell=t=>$('zt').textContent=t;
function zfx(k,keep){Z.fx=FX[k]?k:'tra';ls.s('fx',Z.fx);$('zps').innerHTML=Object.entries(FX).map(([i,f])=>`<button type="button" data-fx="${i}" aria-pressed="${i===Z.fx}">${f.n}</button>`).join('');if(!keep){$('z3').value=FX[Z.fx].rev;$('z5').value=FX[Z.fx].echo}zlab();live()}
$('zps').onclick=async e=>{const b=e.target.closest('[data-fx]');if(!b||zbusy)return;const at=zp?zp.c.currentTime-zp.t0:-1;zfx(b.dataset.fx);if(Z.step!=='m'||!Z.k)return;zhalt();const f=FX[Z.fx];if(Z.k.mau!==f.mau||Z.k.phong!==f.phong)await prep(1);if(at>=0&&Z.k&&$('dst').open)zplay(at)};
function openZ(m){hush();zstop();Object.assign(Z,{voice:null,lag:0,k:null,src:null,beat:null,cut:'',name:'',from:m||null,tone:m?.tone||0,tempo:m?.tempo||100,who:m?m.who:name(whose())||''});zfx(m?.fx||ls.g('fx','tra'));if(m)$('zv').textContent=`Dùng lại đường giọng: ${m.title}, ${day(m.at)}. Chọn đúng file nhạc đã hát.${Z.tone||Z.tempo!==100?` App tự chỉnh nhạc về ${toneT()}, tốc độ ${Z.tempo}% như lúc hát.`:''}`;zton();ztell('');$('zf').value='';zui('a');if(!$('dst').open)$('dst').showModal()}
$('zo').onclick=()=>{if(rec||arming)return say('Đang thu âm. Dừng thu trước đã.');openZ()};
$('zp').onclick=()=>$('zf').click();
$('zf').onchange=async()=>{const f=$('zf').files[0];if(!f||zbusy)return;if(f.size>120e6)return ztell('File quá lớn. Chọn file nhạc dưới 120 MB.');zdemo();zbusy=true;Z.src=Z.beat=null;Z.cut='';zui('a');ztell('Đang mở file nhạc…');
 try{const b=await decode(f);if(b.duration<2)throw 0;if(b.duration>LONG)ztell('Bản nhạc dài quá 20 phút, chọn bài ngắn hơn.');else{Z.src=b;Z.name=f.name.replace(/\.[^.]+$/,'');if(!Z.from){Z.tone=0;Z.tempo=100;zton()}ztell('')}}catch{ztell('Không đọc được file này. Hãy dùng file mp3, m4a hoặc wav.')}zbusy=false;zui('a')};

/* tông và tốc độ của file nhạc */
const toneT=()=>Z.tone?`${Z.tone>0?'tăng':'hạ'} ${Math.abs(Z.tone)} nửa cung`:'tông gốc';
function zton(){$('zto').textContent=toneT();$('ztp').textContent=Z.tempo+'%'}
$('ztn').onclick=e=>{const b=e.target.closest('[data-n]');if(!b||zbusy)return;zdemo();if(b.dataset.n==='t')Z.tone=lim(Z.tone+ +b.dataset.d,-6,6);else Z.tempo=lim(Z.tempo+ +b.dataset.d,70,130);zton()};
let zdm=null;function zdemo(){if(!zdm)return;const d=zdm;zdm=null;try{d.s.stop()}catch{}d.c.close?.().catch(()=>{});$('ztd').textContent='Nghe thử nhạc'}
$('ztd').onclick=async()=>{if(zdm)return zdemo();if(zbusy||!Z.src)return;const c=new LAC;c.resume?.();const me=zdm={c};$('ztd').textContent='Đang chỉnh…';try{const b=await retune(Z.src,Z.tone,Z.tempo,Z.src.duration>60?Z.src.duration*.25:0,20);if(zdm!==me)return;const s=me.s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.onended=()=>zdm===me&&zdemo();s.start();$('ztd').textContent='Dừng nghe'}catch{if(zdm===me)zdemo();ztell('Trình duyệt này chưa đổi tông được. Hãy cập nhật trình duyệt.')}};
async function ztune(){const k=Z.tone+'|'+Z.tempo;if(Z.beat&&Z.cut===k)return;Z.beat=null;Z.beat=await retune(Z.src,Z.tone,Z.tempo);Z.cut=k}

/* --- micro và tai nghe. Đường thu lấy giọng gốc trước mọi hiệu ứng, nên sau khi hát vẫn đổi kiểu giọng được --- */
const openMic=id=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,latency:0,...(id&&{deviceId:{exact:id}})}});
async function engine(){let c,s;try{c=new LAC({latencyHint:'interactive'});c.resume?.();if(!c.audioWorklet)throw{t:'Trình duyệt này quá cũ, chưa thu hai đường được. Hãy cập nhật iOS hoặc dùng Chrome.'};try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch{}
  const id=ls.g('mic','');try{s=await openMic(id)}catch(e){if(!id||e.name==='NotAllowedError')throw e;ls.s('mic','');s=await openMic()}
  const u=URL.createObjectURL(new Blob([TAP],{type:'text/javascript'}));await c.audioWorklet.addModule(u);URL.revokeObjectURL(u);await c.resume()}
 catch(e){s?.getTracks().forEach(t=>t.stop());c?.close?.().catch(()=>{});throw new Error(e.t||(e.name==='NotAllowedError'?'Trình duyệt chưa cho dùng micro. Vào cài đặt trang để cho phép.':e.name==='NotFoundError'?'Máy này không có micro.':'Không mở được micro. Đóng ứng dụng khác đang dùng micro rồi thử lại.'))}
 const mic=c.createMediaStreamSource(s),tap=new AudioWorkletNode(c,'tap'),mute=c.createGain(),mon=c.createGain(),e={c,s,mic,mon,pk:0,top:0,fx:[],set:s.getAudioTracks()[0].getSettings?.()||{}};mute.gain.value=mon.gain.value=0;mic.connect(tap);tap.connect(mute);mute.connect(c.destination);mon.connect(c.destination);
 tap.port.onmessage=({data:d})=>{let p=0;for(const x of d.b)p=Math.max(p,Math.abs(x));e.pk=p;e.top=Math.max(p,e.top*.93);e.take?.(d,p)};
 s.getAudioTracks()[0].onended=()=>Z.eng===e&&(zr?zend('Micro bị ngắt.'):eoff());c.onstatechange=()=>{if(c.state!=='running'&&Z.eng===e)zr?zend('Máy ngắt tiếng giữa chừng.'):eoff()};
 Z.eng=e;$('zon').checked=false;live();mics();return e}
async function mics(){try{const a=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='communications'),now=Z.eng?.set.deviceId||ls.g('mic','');$('zi').innerHTML=a.map((d,i)=>`<option value="${esc(d.deviceId)}" ${d.deviceId===now?'selected':''}>${esc(d.label||'Micro '+(i+1))}</option>`).join('');$('zil').hidden=a.length<2;$('zau').hidden=a.length<2}catch{}}
/* nghe giọng mình kèm hiệu ứng qua tai nghe, mặc định tắt để khỏi hú khi quên cắm tai nghe */
function live(){const e=Z.eng;if(!e)return;const c=e.c,on=$('zon').checked,f=FX[Z.fx],key=on?Z.fx:'';if(e.key!==key){e.fx.forEach(x=>{try{x.disconnect()}catch{}});try{e.mic.disconnect(e.ch.in)}catch{}e.fx=[];e.ch=null;if(on){const ch=e.ch=strip(c,f.mau),v=c.createConvolver(),gv=e.gv=c.createGain(),d=c.createDelay(1),fb=c.createGain(),ge=e.ge=c.createGain(),lp=c.createBiquadFilter();v.buffer=ir(c,f.phong);d.delayTime.value=f.ms/1000;fb.gain.value=f.fb;lp.type='lowpass';lp.frequency.value=3500;e.mic.connect(ch.in);ch.out.connect(e.mon);ch.out.connect(v);v.connect(gv);gv.connect(e.mon);ch.out.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(ge);ge.connect(e.mon);e.fx=[ch.out,v,gv,d,fb,ge,lp]}e.key=key}
 if(on){e.gv.gain.value=+$('z3').value/100*2;e.ge.gain.value=+$('z5').value/100*1.2}e.mon.gain.setTargetAtTime(on?+$('zgm').value/100:0,c.currentTime,.02);if(e.bg)e.bg.gain.setTargetAtTime(+$('zgb').value/100,c.currentTime,.02);
 const ms=lagMs(e);$('zla').textContent=on?(ms>35?`Tiếng tới tai trễ khoảng ${ms} ms. Nghe vướng thì tắt mục này: bản lưu vẫn có đủ hiệu ứng.`:'Nếu nghe tiếng hú, tắt mục này và cắm tai nghe.'):'Chỉ bật khi đã cắm tai nghe, mở loa ngoài sẽ hú.'}
$('zon').onchange=$('zgm').oninput=$('zgb').oninput=live;
function eoff(){const e=Z.eng;if(!e)return;Z.eng=null;e.c.onstatechange=null;e.s.getTracks().forEach(t=>{t.onended=null;t.stop()});e.c.close?.().catch(()=>{});try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch{}if($('dst').open)zui(Z.step)}
const MICT=['App thu mọi tiếng micro nghe được: giọng hát và tiếng xung quanh.','Bản thu chỉ nằm trên máy này, không gửi đi đâu cho tới khi bạn tự gửi.','Giữ màn hình sáng khi thu.'];
$('zte').onclick=()=>{if(zbusy)return;if(Z.eng)return eoff();askMic('rok','Thu âm giọng hát',MICT,async()=>{if(zbusy||Z.eng)return;zbusy=true;ztell('Đang bật micro…');try{await engine();ztell('')}catch(e){ztell(e.message)}zbusy=false;if(!$('dst').open)return eoff();zui('a')})};
$('zi').onchange=async()=>{ls.s('mic',$('zi').value);if(!Z.eng||zbusy)return;eoff();zbusy=true;try{await engine()}catch(e){ztell(e.message)}zbusy=false;zui('a')};
/* tự dò: mở từng micro khoảng một giây trong lúc người dùng hát, micro nào nghe to nhất thì chọn */
$('zau').onclick=async()=>{if(zbusy)return;const ids=[...$('zi').options].map(o=>[o.value,o.textContent]);eoff();zbusy=true;const c=new LAC;c.resume?.();let best=null;for(const[id,n]of ids){ztell(`Đang nghe “${n}”. Cứ hát hoặc nói liên tục…`);let s;try{s=await openMic(id);const a=c.createAnalyser(),u=new Float32Array(a.fftSize=2048);c.createMediaStreamSource(s).connect(a);let e=0;for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,90));if(i<3)continue;a.getFloatTimeDomainData(u);for(const x of u)e+=x*x}if(!best||e>best.e)best={id,n,e}}catch{}s?.getTracks().forEach(t=>t.stop())}c.close().catch(()=>{});
 if(best?.e>1e-3){ls.s('mic',best.id);try{await engine();ztell(`Đã chọn “${best.n}”.`)}catch(e){ztell(e.message)}}else ztell('Chưa micro nào nghe thấy giọng. Kiểm tra dây cắm rồi dò lại.');zbusy=false;if(!$('dst').open)return eoff();zui('a')};

$('zgo').onclick=async()=>{if(!Z.src||zbusy)return;zdemo();const playing=mode==='remote'?link.st?.play:st.play;if(playing)run('toggle');
 if(Z.from){zbusy=true;zui('a');ztell('Đang chuẩn bị nhạc và giọng…');try{const m=Z.from,b=await decode(await sound(m));await ztune();Z.voice=b.getChannelData(0);Z.lag=m.lag||0;Z.title=m.song||Z.name}catch{zbusy=false;zui('a');return ztell('Không mở được đường giọng hoặc file nhạc này.')}zbusy=false;return prep()}
 askMic('rok','Thu âm giọng hát',MICT,zrec)};
async function zrec(){if(zr||zbusy)return;zbusy=true;zui('a');const fail=t=>{zbusy=false;zui('a');ztell(t)};
 try{if(!Z.eng){ztell('Đang bật micro…');await engine()}ztell(Z.tone||Z.tempo!==100?'Đang đổi tông và tốc độ nhạc…':'');await ztune()}catch(e){return fail(e.message||'Chưa đổi được tông nhạc. Đưa về tông gốc rồi thử lại.')}
 const e=Z.eng;if(!$('dst').open){eoff();return fail('')}if(!e)return fail('Micro bị ngắt. Bấm thu lại.');
 const c=e.c,src=c.createBufferSource(),bg=e.bg=c.createGain();bg.gain.value=+$('zgb').value/100;src.buffer=Z.beat;src.connect(bg);bg.connect(c.destination);
 const T=c.currentTime+3.2,me=zr={c,e,src,T,first:null,parts:[],n:0,max:0,lag:lagMs(e)/1000};zbusy=false;
 e.take=(d,p)=>{if(zr!==me)return;if(me.first===null)me.first=d.f;const o=new Int16Array(d.b.length);for(let i=0;i<o.length;i++)o[i]=Math.max(-1,Math.min(1,d.b[i]))*32767;if(c.currentTime>T)me.max=Math.max(me.max,p);me.parts.push(o);me.n+=o.length};
 src.onended=()=>{if(zr===me)setTimeout(()=>zr===me&&zend(),700)};src.start(T);lock();$('zw').textContent='';zui('r');ztell('')}
setInterval(()=>{const e=Z.eng;if(e)for(const[l,t]of[['zl','zlt'],['zl2','zlt2']]){$(l).style.width=Math.min(100,Math.sqrt(e.pk)*100)+'%';const q=e.top>.97;$(l).classList.toggle('hot',q);$(t).textContent=q?'Quá to, để mic xa miệng ra':e.top<.004?'Chưa có tiếng':e.top<.06?'Hơi nhỏ, lại gần mic':'Vừa'}
 const r=zr;if(!r)return;const t=r.c.currentTime-r.T;$('zc').textContent=t<0?Math.ceil(-t):mmss(t)||'0:00';$('zd').textContent=t<0?'Chuẩn bị…':'/ '+mmss(Z.beat.duration);if(t>6)$('zw').textContent=r.max<.004?'Chưa nghe thấy giọng. Kiểm tra micro của tai nghe.':''},120);
function zoff(r){try{r.src.onended=null;r.src.stop()}catch{}r.e.take=null;r.e.bg=null}
/* dừng thu: cắt giọng cho khớp điểm nhạc bắt đầu, lưu ngay đường giọng riêng, rồi mới trộn */
async function zend(why='',quit){const r=zr;if(!r)return;zr=null;const rate=r.c.sampleRate,t=r.c.currentTime-r.T;zoff(r);eoff();const skip=Math.round(r.T*rate)-(r.first??0),n=Math.max(0,r.n-skip);
 if(t<2||n<rate){if(!quit){zui('a');ztell('Bản thu quá ngắn, chưa lưu.')}return}
 const c=new OAC(1,Math.ceil(n/rate*SRT),SRT),b=c.createBuffer(1,n,rate),x=b.getChannelData(0);let p=-skip;for(const a of r.parts){for(let i=0;i<a.length;i++,p++)if(p>=0&&p<n)x[p]=a[i]/32767}r.parts=[];
 if(!quit){zui('m');$('zx').hidden=true;$('zq').textContent='Đang lưu đường giọng…'}const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start();const v=(await c.startRendering()).getChannelData(0);Z.voice=v;Z.lag=r.lag;Z.title=Z.name;
 const m={id:Date.now().toString(36)+rid(),vid:'',who:Z.who,title:Z.name+' (đường giọng)',song:Z.name,kind:'v',lag:r.lag,tone:Z.tone,tempo:Z.tempo,fx:Z.fx,at:Date.now(),dur:Math.round(v.length/SRT),type:'audio/wav'};const ok=await store(m,wav(v));if(why||quit)say((why?why+' ':'')+(ok?'Đã lưu đường giọng trong Bản thu.':'Máy hết chỗ, chưa lưu được đường giọng.'));
 if(!quit)prep()}
/* chuẩn bị trộn: làm sạch giọng, đo hai đường, tính mức tự động */
async function prep(keep){zui('m');$('zx').hidden=true;zbusy=true;const V=Z.voice,f=FX[Z.fx];try{$('zq').textContent='Đang làm sạch giọng…';await idle();const q=await polish([V],{mau:f.mau});$('zq').textContent='Đang cân bằng giọng và nhạc…';await idle();const wb=await room5(q.d,f.phong),w=wb.getChannelData(0);if(Z.voice!==V||!$('dst').open)return;
 const fv=frames([q.d]),lv=level(fv),fb=frames(chans(Z.beat),-Math.round(Z.lag*SRT),V.length);let pb=0,n=0;for(let i=0;i<fb.length;i++)if(lv.on[i]&&fb[i]>1e-7){pb+=fb[i];n++}if(!n){const l=level(fb);pb=l.mean;n=1}pb=pb/n||1e-4;const pv=lv.mean||1e-4;
 let ew=0,ed=0;for(let i=0;i<w.length;i+=7){ew+=w[i]*w[i];ed+=q.d[i]*q.d[i]}const nw=ew?Math.sqrt(ed/ew):0;for(let i=0;i<w.length;i++)w[i]*=nw;
 Z.k={mau:f.mau,phong:f.phong,n:q.d.length,db:q.buf,wb,pv,pb,b0:1,v0:Math.min(30,Math.sqrt(pb/pv)*db2(2))};if(!keep)zauto();$('zq').textContent=q.heard<2||q.raw<1e-7?'Gần như không có tiếng hát trong đường giọng. Kiểm tra micro rồi thu lại.':'Đã cân bằng xong. Nghe thử, chỉnh nếu cần rồi lưu.';$('zx').hidden=false}
 catch(e){$('zq').textContent='Máy không đủ bộ nhớ để trộn bài này. Đường giọng vẫn còn trong Bản thu. Đóng bớt ứng dụng rồi thử lại.'}finally{zbusy=false}}
function zauto(){$('z1').value=$('z2').value=$('z4').value=0;$('z3').value=FX[Z.fx].rev;$('z5').value=FX[Z.fx].echo;zlab()}
function zlab(){const s=x=>(x>0?'+':'')+x;$('y1').textContent=s(+$('z1').value)+' dB';$('y2').textContent=s(+$('z2').value)+' dB';$('y3').textContent=$('z3').value+'%';$('y5').textContent=$('z5').value+'%';const d=+$('z4').value;$('y4').textContent=d?`${d>0?'sớm lên':'lùi lại'} ${Math.abs(d)} ms`:'tự động'}
/* nghe thử bằng đúng hệ số của bản lưu */
const outLen=()=>Math.min(Z.beat.length,Math.max(Z.k.n,1));
function zplay(at=0){zhalt();const c=new LAC;c.resume?.();const g=gains(),cp=c.createDynamicsCompressor();cp.threshold.value=-3;cp.knee.value=0;cp.ratio.value=20;cp.attack.value=.001;cp.release.value=.1;cp.connect(c.destination);
 const G=[1,2,3,4].map((_,i)=>{const x=c.createGain();if(i<3)x.connect(cp);return x}),mg=c.createChannelMerger(2),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3600;lp.Q.value=.5;mg.connect(lp);lp.connect(cp);TAPS.forEach(k=>{const d=c.createDelay(3),a=c.createGain(),b=c.createGain(),z=Math.pow(g.fb,k-1);d.delayTime.value=k*g.D/SRT;a.gain.value=z*(k&1?1:.45);b.gain.value=z*(k&1?.45:1);G[3].connect(d);d.connect(a);d.connect(b);a.connect(mg,0,0);b.connect(mg,0,1)});const bufs=[Z.k.db,Z.k.wb,Z.beat];zp={c,G,cp,bufs,on:[],t0:0,at};zseek(at);zset(g);$('zy').textContent='Dừng nghe'}
function zseek(at){const p=zp;if(!p)return;p.on.forEach(s=>{s.onended=null;try{s.stop()}catch{}});const g=gains(),T=p.c.currentTime+.08,off=g.at/SRT;p.t0=T-at;p.off=g.at;p.on=p.bufs.map((b,i)=>{const s=p.c.createBufferSource();s.buffer=b;s.connect(p.G[i]);if(!i)s.connect(p.G[3]);if(i===2)s.start(T,Math.min(at,b.duration));else{const q=at-off;q>=0?s.start(T,Math.min(q,b.duration)):s.start(T-q,0)}return s})}
function zset(g=gains()){if(!zp)return;const v=[g.v,g.w,g.b,g.e];zp.G.forEach((x,i)=>x.gain.setTargetAtTime(v[i],zp.c.currentTime,.02))}
function zhalt(){if(!zp)return;const p=zp;zp=null;p.on.forEach(s=>{try{s.stop()}catch{}});p.c.close?.().catch(()=>{});$('zy').textContent='Nghe thử';$('zk').value=0;$('zm').textContent=''}
setInterval(()=>{if(!zp)return;const t=Math.max(0,zp.c.currentTime-zp.t0),d=outLen()/SRT;if(t>=d)return zhalt();$('zk').value=t/d*1000;$('zm').textContent=(mmss(t)||'0:00')+' / '+mmss(d)},250);
$('zy').onclick=()=>zp?zhalt():zplay();$('zk').onchange=()=>{const t=$('zk').value/1000*outLen()/SRT;zp?zseek(t):zplay(t)};
for(const x of['z1','z2','z3','z4','z5'])$(x).oninput=()=>{zlab();if(Z.k)zset();live()};$('z4').onchange=()=>{if(zp)zseek(Math.max(0,zp.c.currentTime-zp.t0))};$('zu').onclick=()=>{zauto();zset();if(zp)zseek(Math.max(0,zp.c.currentTime-zp.t0))};
$('zs').onclick=async()=>{if(zbusy||!Z.k)return;zhalt();zbusy=true;$('zx').inert=true;$('zs').disabled=true;const g=gains();try{const n=outLen(),K=tracks(),b=await mp3(n,(i,c)=>blend(K,i,c,g),p=>$('zq').textContent=`Đang trộn và nén MP3… ${Math.round(p*100)}%`);
 const ok=await store({id:Date.now().toString(36)+rid(),vid:'',who:Z.who,title:Z.title,kind:'x',at:Date.now(),dur:Math.round(n/SRT),type:'audio/mpeg'},b);$('zq').textContent=ok?'Đã lưu bản trộn. Mở Bản thu để nghe, gửi hoặc lưu file. Chỉnh thêm rồi lưu lần nữa sẽ thành bản mới.':'Máy hết chỗ nên bản trộn chưa lưu hẳn. Mở Bản thu, bấm Gửi hoặc lưu file ngay.'}
 catch{$('zq').textContent='Chưa trộn được. Đóng bớt ứng dụng rồi thử lại.'}zbusy=false;$('zx').inert=false;$('zs').disabled=false};
$('ze').onclick=()=>zend();$('za').onclick=()=>{const r=zr;if(!r)return;zr=null;zoff(r);zrec()};$('zb').onclick=()=>{zhalt();openZ()};
function zstop(){zhalt();zdemo();if(zr)zend('',true);else eoff()}
$('dst').addEventListener('close',()=>{zstop();Object.assign(Z,{k:null,voice:null,src:null,beat:null,cut:''})});$('zz').onclick=async()=>{$('dst').close();await loadTakes();drawTakes();$('dth').showModal()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){zhalt();zdemo();if(IOS||AND){zr?zend('Bạn vừa rời app.'):eoff()}}});

/* --- làm rõ một bản thu hát cùng YouTube: không tách được giọng khỏi nhạc, chỉ làm cả bản to, rõ và đều hơn --- */
async function clearer(m,b){if(zbusy)return say('Đang xử lý bản khác, đợi một chút.');zbusy=true;const t=b.textContent;b.disabled=true;try{b.textContent='Đang làm rõ…';await idle();const a=await decode(await sound(m)),q=await polish(chans(a),{room:1}),lv=level(frames([q.d])),g=Math.min(20,db2(-15.5)/Math.sqrt(lv.mean||1));
 const f=await mp3(q.d.length,(i,n)=>{const l=q.d.slice(i,i+n);for(let j=0;j<n;j++)l[j]*=g;return[l,l.slice()]},p=>b.textContent=`Đang làm rõ… ${Math.round(p*100)}%`,160);const ok=await store({...m,id:Date.now().toString(36)+rid(),title:m.title+' (làm rõ)',kind:'c',type:'audio/mpeg',dur:Math.round(q.d.length/SRT),lost:0},f);say(ok?'Đã thêm bản làm rõ, bản gốc còn nguyên':'Máy hết chỗ, bấm Gửi hoặc lưu file ngay')}catch{say('Chưa làm rõ được bản này');b.disabled=false;b.textContent=t}zbusy=false}
$('zo').hidden=!OAC||!LAC||typeof Worker==='undefined';
