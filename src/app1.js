const $=i=>document.getElementById(i),stage=$('stage');
// Tiền tố riêng: trang khác cùng tên miền github.io dùng chung localStorage với trang này
const ls={g(k,d){try{return JSON.parse(localStorage.getItem('bttk.'+k))??d}catch{return d}},s(k,x){try{localStorage.setItem('bttk.'+k,JSON.stringify(x))}catch{}}};
const P={play:'M7 4l11 7-11 7z',pause:'M7 4v14M15 4v14',heart:'M11 18C4 13 3 9 4 6.500c1.500-3 5.500-3 7 0 1.500-3 5.500-3 7 0 1 2.500 0 6.500-7 11.500z',top:'M11 18V8M6 12l5-5 5 5M5 3h12',x:'M5 5l12 12M17 5L5 17',up:'M11 17V5M6 10l5-5 5 5',add:'M3 5h11M3 10h11M3 15h6M16 12v7M12.500 15.500h7',ok:'M4 11l5 5 9-10',pen:'M4 18l1-4L15 4l3 3L8 17z'};
const ic=(d,f)=>`<svg class="i" viewBox="0 0 22 22"${f?' style="fill:currentColor"':''}><path d="${d}"/></svg>`,esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
document.querySelectorAll('svg.i').forEach(s=>s.setAttribute('viewBox','0 0 22 22'));
const plain=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9#]+/g,' ').trim(),initials=s=>plain(s).split(' ').map(w=>w[0]).join('');
const mmss=t=>t>0&&isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'',lim=(x,a,b)=>Math.min(b,Math.max(a,x)),YID=/^[\w-]{11}$/,DAY=864e5;
let tt;const say=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3400)};

/* sân khấu lúc chờ */
$('cur').innerHTML=[...Array(5)].map((_,i)=>`<path d="M${i*62-40} -10h74q${i%2?14:-10} 460 ${18-i*9} 930h-92z" fill="url(#gF)"/><path d="M${1600-i*62+40} -10h-74q${i%2?-14:10} 460 ${-18+i*9} 930h92z" fill="url(#gF)"/>`).join('')+'<path d="M0 0h1600v64q-100 60-200 0t-200 0-200 0-200 0-200 0-200 0-200 0-200 0z" fill="#9c1c45"/><path d="M0 64q100 60 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0" fill="none" stroke="#ffc9b0" stroke-width="7"/>';
$('tile').innerHTML=[...Array(7)].map((_,i)=>`<ellipse cx="800" cy="215" rx="${i*20}" ry="118"/><path d="M680 ${115+i*33}h240"/>`).join('');
$('rays').innerHTML=[-58,-34,-12,12,34,58].map(a=>`<path d="M790 215h20l70 760h-160z" fill="url(#gL)" opacity=".5" transform="rotate(${a} 800 215)"/>`).join('');

/* ===== dữ liệu =====
   Một kho bản ghi R, khoá là id, bản ghi có m (lúc sửa) lớn hơn thì thắng khi gộp:
   - bài:   id là mã video YouTube (11 ký tự)
   - người: id 'p:xxxxxx'
   - dịp:   id 'o:<tên không dấu>'
   - mục:   id 'e:xxxxxx:<mã video>', là bài đó trong kho riêng của người đó */
const T=(x,n)=>typeof x==='string'?x.slice(0,n):'',N=x=>+x||0;
const ST={muon:'Muốn hát',tap:'Đang tập',thuoc:'Đã thuộc'},KEYS=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'],ALLK=[...KEYS,...KEYS.map(k=>k+'m')];
const cleanSong=s=>s&&YID.test(s.id)?{id:s.id,title:T(s.title,140),singer:T(s.singer,80),author:T(s.author,80),tone:T(s.tone,30),genre:T(s.genre,40),ch:T(s.ch,80),dur:T(s.dur,9),bad:s.bad?1:0,own:s.own?1:0,yt:N(s.yt),m:N(s.m),del:s.del?1:0}:null;
function clean(r){if(!r||typeof r.id!=='string')return null;const m=N(r.m),del=r.del?1:0;
 if(/^p:[a-z0-9]{6}$/.test(r.id))return{id:r.id,name:T(r.name,24)||'Người hát',voice:['nam','nữ'].includes(r.voice)?r.voice:'',add:N(r.add),m,del};
 if(/^o:[a-z0-9 #]{1,40}$/.test(r.id))return{id:r.id,name:T(r.name,30),add:N(r.add),m,del};
 const e=r.id.match(/^e:([a-z0-9]{6}):([\w-]{11})$/);
 if(e)return{id:r.id,p:'p:'+e[1],v:e[2],st:ST[r.st]?r.st:'muon',key:ALLK.includes(r.key)?r.key:'',best:r.best?1:0,occ:(Array.isArray(r.occ)?r.occ:[]).map(x=>T(x,30)).filter(Boolean).slice(0,30),plays:N(r.plays),last:N(r.last),add:N(r.add),m,del};
 return cleanSong(r)}
const R=new Map(ls.g('recs',[]).map(clean).filter(Boolean).map(r=>[r.id,r]));
const get=id=>{const r=R.get(id);return r&&!r.del?r:null},all=t=>[...R.values()].filter(r=>!r.del&&(t==='s'?r.id.length===11&&r.id[1]!==':':r.id.startsWith(t+':')));
const people=()=>all('p').sort((a,b)=>a.add-b.add||a.id.localeCompare(b.id)),ent=(v,p)=>get('e:'+p.slice(2)+':'+v),ents=p=>all('e').filter(e=>(p?e.p===p:get(e.p))&&get(e.v)),has=(v,p)=>!!(p?ent(v,p):ents('').some(e=>e.v===v));
let kick=()=>{},mode='tv',link={},tab='mine',flt='',occ='',key=ls.g('key',''),who=ls.g('who',''),queue=[];
const keep=()=>{ls.s('recs',[...R.values()]);kick()};
const draw=()=>{ppl();tabs();list();fitBtn()};
function merge(a){let n=0;for(const r of Array.isArray(a)?a.slice(0,20000):[]){const s=clean(r);if(!s)continue;const o=R.get(s.id);if(!o||s.m>o.m){R.set(s.id,s);n++}}if(n){if(who&&!get(who))who='';keep();draw()}return n}
function putAll(a){const o=a.map(([id,d])=>{const r=clean({...R.get(id),id,...d,m:Math.max(Date.now(),(R.get(id)?.m||0)+1)});R.set(id,r);return r});for(const r of o)queue.forEach(x=>{if(x.s.id===r.id)x.s=r});keep();draw();send({t:'recs',s:o});return o}
const put=(id,d)=>putAll([[id,d]])[0],rid=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32%31]).join('');
const newPerson=(name,voice)=>put('p:'+rid(),{name,voice,add:Date.now(),del:0});
/* bài mới lưu vào kho của ai: người đang chọn, hoặc người chọn gần nhất */
const whose=()=>{if(who&&get(who))return who;const l=ls.g('last','');return get(l)?l:people()[0]?.id||''};
/* chỉ gọi khi thật sự lưu bài: chưa có ai thì tạo người đầu tiên */
const owner=()=>whose()||newPerson('Tôi','').id;
const name=p=>get(p)?.name||'',nameOf=p=>people().length>1?' của '+name(p):'';
function save(s,quiet,p=owner()){const e=ent(s.id,p);if(e&&get(s.id))return get(s.id);const a=[],o=R.get(s.id);if(!o||o.del)a.push([s.id,{...cleanSong(s),del:0}]);
 if(!e){const old=R.get('e:'+p.slice(2)+':'+s.id);a.push(['e:'+p.slice(2)+':'+s.id,{st:'muon',best:0,...(old&&{plays:old.plays,last:old.last}),occ:[],add:Date.now(),del:0}])}putAll(a);if(!quiet)say(`Đã lưu "${s.title}" vào kho${nameOf(p)}`);return get(s.id)}
function drop(v,p){const t=get(v)?.title,a=[['e:'+p.slice(2)+':'+v,{del:1}]];if(!ents('').some(e=>e.v===v&&e.p!==p))a.push([v,{del:1}]);putAll(a);say(`Đã bỏ "${t}" khỏi kho${nameOf(p)}`)}

/* ----- tông ----- */
const FLAT={'Db':'C#','D#':'Eb','Gb':'F#','G#':'Ab','A#':'Bb','Cb':'B','Fb':'E','E#':'F','B#':'C'};
const keyOf=t=>{const m=String(t||'').match(/(?:^|[\s,])([A-G](?:#|b)?)(m?)$/);return m?(FLAT[m[1]]||m[1])+m[2]:''};
const pos=k=>(KEYS.indexOf(k.replace('m',''))+(k.endsWith('m')?3:0))%12; // giọng thứ quy về giọng trưởng song song
const gap=(vid,my)=>{let d=(pos(vid)-pos(my)+12)%12;return d>6?d-12:d};
const gapText=(vk,my)=>{const d=gap(vk,my);return d===0?'đúng tông':d===6?'lệch 6 nửa cung':`${d>0?'cao':'thấp'} hơn ${Math.abs(d)} nửa cung`};
function toneHTML(s,e){const vk=keyOf(s.tone),my=e?.key;if(my&&vk){const d=gap(vk,my);return`<b>Tông ${my}</b><span class="${d?'lech':'dung'}">${d?`bản này ${vk}, ${gapText(vk,my)}`:'bản này đúng tông'}</span>`}return my?`<b>Tông ${my}</b>`:s.tone?`<span>Bản tông ${esc(s.tone)}</span>`:''}

/* ----- nhiều bản video của cùng một bài ----- */
const gk=s=>plain(s.title)||s.id;
function pickBest(g){return g.find(x=>x.e.best)||[...g].sort((a,b)=>{const f=x=>{const v=keyOf(x.s.tone);return x.e.key&&v?Math.abs(gap(v,x.e.key)):7};return f(a)-f(b)||b.e.plays-a.e.plays||a.e.add-b.e.add})[0]}
function groups(es){const m=new Map;for(const e of es){const s=get(e.v);if(!s)continue;const k=e.p+'|'+gk(s);(m.get(k)||m.set(k,[]).get(k)).push({s,e})}return[...m].map(([k,g])=>{const b=pickBest(g);return{k,b,g:[b,...g.filter(x=>x!==b)],last:Math.max(...g.map(x=>x.e.last)),plays:g.reduce((n,x)=>n+x.e.plays,0),st:['thuoc','tap','muon'].find(t=>g.some(x=>x.e.st===t))}})}
const mates=(s,p)=>ents(p).filter(e=>gk(get(e.v))===gk(s));
/* tông, mức thuộc và dịp là của bài, nên ghi cho mọi bản cùng tên */
const setSong=(s,p,d)=>putAll(mates(s,p).map(e=>[e.id,d]));
const setBest=(v,p,d={})=>putAll(mates(get(v),p).map(e=>[e.id,{...d,best:e.v===v?1:0}]));

/* ----- dịp ----- */
const OCC=['Tết','Đám cưới','Họp lớp','Song ca'],occs=()=>[...OCC,...all('o').sort((a,b)=>a.add-b.add).map(o=>o.name).filter(n=>!OCC.includes(n))];

const AV=['#ffc58f','#5ff0dc','#ffb3c7','#c9e265','#a9c8ff','#f3d34a','#d9b8ff'];
const av=(p,s='')=>{const i=people().findIndex(x=>x.id===p);return`<span class="av ${s}" style="background:${AV[(i<0?0:i)%AV.length]}" aria-hidden="true">${esc([...name(p)][0]?.toUpperCase()||'?')}</span>`};
function ppl(){const a=people();if(a.length<2&&!who&&a[0])who=a[0].id;
 $('ppl').innerHTML=(a.length>1?`<button class="pl ${who?'':'on'}" data-p="" aria-pressed="${!who}">Cả nhà</button>`:'')+a.map(p=>`<button data-p="${p.id}" class="${p.id===who?'on':''}" aria-pressed="${p.id===who}">${av(p.id)}${esc(p.name)}</button>${p.id===who?`<button class="pn" data-pe="${p.id}" title="Sửa ${esc(p.name)}" aria-label="Sửa ${esc(p.name)}">${ic(P.pen)}</button>`:''}`).join('')+`<button class="pl" data-pe="">+ Thêm người</button>`}
function setWho(p){who=p;ls.s('who',p);if(p)ls.s('last',p);voice();if(tab==='yt')tab='mine';$('s').value='';draw();$('list').scrollTop=0}
function voice(){const v=get(whose())?.voice;if(v){$('ov').value='tone '+v}}
$('ppl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('pe'in b.dataset)openPe(b.dataset.pe);else setWho(b.dataset.p)};
let pe;function openPe(id){pe=id;const p=get(id);$('ph').textContent=p?'Sửa người hát':'Thêm người hát';$('pn').value=p?.name||'';$('pv').value=p?.voice||'';$('pe').textContent='';$('px').hidden=!p||people().length<2;$('px').textContent='Xoá người này';$('dpe').showModal();$('pn').focus()}
$('fpe').onsubmit=e=>{e.preventDefault();const n=$('pn').value.trim(),v=$('pv').value;if(!n)return $('pe').textContent='Nhập tên người hát.';if(people().some(p=>p.id!==pe&&plain(p.name)===plain(n)))return $('pe').textContent='Đã có người tên này. Đặt tên khác để khỏi nhầm.';const p=pe?put(pe,{name:n,voice:v}):newPerson(n,v);$('dpe').close();setWho(p.id);say(pe?'Đã lưu':`Đã thêm ${n}. Kho bài của ${n} đang trống.`)};
$('px').onclick=()=>{const n=ents(pe).length;if($('px').textContent[0]==='X'&&n){$('px').textContent=`Bấm lần nữa để xoá cả ${n} bài`;return}const nm=name(pe),es=ents(pe),left=new Set(ents('').filter(e=>e.p!==pe).map(e=>e.v));who='';putAll([[pe,{del:1}],...es.map(e=>[e.id,{del:1}]),...es.filter(e=>!left.has(e.v)).map(e=>[e.v,{del:1}])]);$('dpe').close();setWho(people()[0]?.id||'');say(`Đã xoá ${nm}`)};

/* đọc tên bài, tông, giọng từ tiêu đề video YouTube */
const cap=s=>s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s(\-&/])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()):s;
