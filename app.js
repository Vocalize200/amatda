'use strict';
const $ = s => document.querySelector(s);
const icons = {
 gear:'M10 2h4l.6 2.5 2 .9 2.3-1.1 2.1 3.5-1.8 2v4.4l1.8 2-2.1 3.5-2.3-1.1-2 .9L14 22h-4l-.6-2.5-2-.9-2.3 1.1L3 16.2l1.8-2V9.8L3 7.8l2.1-3.5 2.3 1.1 2-.9Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',
 folder:'M3 6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z',
 plus:'M5 12h14m-7-7v14',close:'M6 6l12 12M6 18L18 6',
 reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',down:'M6 9l6 6 6-6',
 repeat:'M3 10q0-5 5-5h12l-3-3m3 3-3 3M21 14q0 5-5 5H4l3 3m-3-3 3-3',
 drag:'M5 7h14M5 12h14M5 17h14',check:'M5 12l5 5 9-10',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 upload:'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5'
};
icons.newFolder=icons.folder+'M9 13h6m-3-3v6';
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(act,label,html,cls='')=>`<button type="button" data-act="${act}" aria-label="${label}" title="${label}" class="${cls}">${html}</button>`;
const days=[...'일월화수목금토'], themes={modern:'모던','dark-modern':'다크 모던',win98:'윈도우 98','frutiger-aero':'프루티거 에어로'};
const pad=n=>String(n).padStart(2,'0');
const key=d=>[String(d.getFullYear()).padStart(4,'0'),pad(d.getMonth()+1),pad(d.getDate())].join('-');
// 현지 날짜를 UTC 자정에 매핑해 일광 절약 시간과 무관하게 일수를 계산한다.
const stamp=s=>Date.parse(s+'T00:00:00Z');
const shift=(s,n)=>new Date(stamp(s)+86400000*n).toISOString().slice(0,10);
const weekday=s=>new Date(stamp(s)).getUTCDay();
let today=key(new Date());
const uid=()=>crypto.randomUUID?.() || 'n'+Date.now()+Math.random().toString(36).slice(2);
const make=(name,parent='',type='task',mode='none',date=today,week='')=>({id:uid(),name,parent,type,mode,date,week,done:'',closed:false});
function sample(){
 const f=make('아 맞다 (출근)','','folder');
 return {version:1,theme:'modern',hide:false,items:[f,
 ...['장갑','비상용 가위','노트','이어폰'].map(n=>make(n,f.id,'task','weekly',today,'12345')),
 make('편의점에서 종이컵 사기','','task','once'),
 make('이번 주 단편 소설 한 권 독파하기','','task','cycle',today,'3')]};
}
const isFolder=x=>x.type==='folder';
const deadline=x=>['cycle','due'].includes(x.mode);
const due=x=>x.mode==='cycle'?shift(today,(Number(x.week)-weekday(today)+7)%7):x.date;
const period=x=>x.mode==='cycle'?due(x):x.mode==='weekly'?today:'yes';
const checked=x=>x.done===period(x);
// 기한이 지난 미완료 건은 계속 알리고, 완료한 과거 건은 폴더에 보관한다.
const active=x=>x.mode==='cycle'||(x.mode==='due'&&(x.date>=today||!checked(x)))||
 (x.mode==='once'&&x.date===today)||(x.mode==='weekly'&&x.week.includes(weekday(today)));
const validDate=s=>typeof s==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(stamp(s))&&shift(s,0)===s;
// 백업의 필드, 부모 참조 및 순환 여부를 모두 검사한 후에만 교체한다.
function validate(d){
 if(d?.version!==1||typeof d.theme!=='string'||!Object.hasOwn(themes,d.theme)||typeof d.hide!=='boolean'||!Array.isArray(d.items))throw Error();
 const map=new Map();
 for(const x of d.items){
  if(typeof x.id!=='string'||!/^[-\w]+$/.test(x.id)||map.has(x.id)||typeof x.parent!=='string'||
   typeof x.name!=='string'||!x.name.trim()||typeof x.closed!=='boolean'||!['folder','task'].includes(x.type)||
   !['none','once','due','weekly','cycle'].includes(x.mode)||isFolder(x)&&x.mode!=='none'||!validDate(x.date)||
   typeof x.week!=='string'||!/^0?1?2?3?4?5?6?$/.test(x.week)||x.mode==='weekly'&&!x.week||x.mode==='cycle'&&x.week.length!==1||
   x.done!==''&&(['weekly','cycle'].includes(x.mode)?!validDate(x.done):x.done!=='yes'))throw Error();
  map.set(x.id,x);
 }
 for(let x of d.items){
  const seen=new Set();
  while(x.parent){
   if(seen.has(x.id))throw Error();
   seen.add(x.id); x=map.get(x.parent);
   if(!x||!isFolder(x))throw Error();
  }
 }
 return d;
}
const storage='amatda-v1';
let state,tab='today',timer,blocked=false;
function toast(s){
 $('#toast').textContent=s;clearTimeout(timer);
 timer=setTimeout(()=>$('#toast').textContent='',3000);
}
try{
 const raw=localStorage.getItem(storage);
 state=raw===null?sample():validate(JSON.parse(raw));
}catch{state=sample();blocked=true;alert('저장소를 읽지 못했습니다. 기존 내용을 보호하기 위해 임시 모드로 실행합니다.');}
function save(){
 try{if(blocked)throw Error();localStorage.setItem(storage,JSON.stringify(state));}
 catch{toast('저장 실패 · 설정에서 백업해 주세요');}
}
const get=id=>state.items.find(x=>x.id===id);
const children=id=>state.items.filter(x=>x.parent===id);
function inside(x,id){
 while(x){if(x.id===id)return true;x=get(x.parent);}
 return false;
}
function path(x){
 const names=[];
 while(x){names.unshift(x.name);x=get(x.parent);}
 return names.join(' / ');
}
const weekName=w=>({'12345':'평일','06':'주말','0123456':'매일'}[w]||[...w].map(i=>days[i]).join('·'));
function info(x){
 const repeat=['weekly','cycle'].includes(x.mode);
 let label=repeat?(x.mode==='cycle'?'매주 '+days[x.week]+'요일까지':weekName(x.week)):x.date===today?'오늘':x.date;
 if(x.mode==='due')label+='까지';
 const diff=(stamp(due(x))-stamp(today))/86400000;
 const badge=deadline(x)?`<b class="badge ${diff<=0?'urgent':''}">${diff<0?'D+'+(-diff)+' (지남)':diff?'D-'+diff:'D-Day'}</b>`:'';
 return x.mode==='none'?'':`<small class="${repeat?'repeat':'once'}">${icon(repeat?'repeat':'calendar')}${label}${badge}</small>`;
}
const all=()=>tab==='all';
function row(x){
 const f=isFolder(x), done=checked(x);
 const nested=f&&(!all()||!x.closed)?tree(x.id):'';
 if(f&&!all()&&!nested)return '';
 if(!f&&(!all()&&(!active(x)||deadline(x))||state.hide&&done&&!all()))return '';
 return wrap(x,nested);
}
function wrap(x,nested=''){
 const f=isFolder(x), done=checked(x);
 const tasks=f?state.items.filter(t=>!isFolder(t)&&inside(t,x.id)&&(all()||active(t)&&!deadline(t))):[];
 const title='<span class="name">'+esc(x.name)+'</span>';
 const count=tasks.filter(checked).length+'/'+tasks.length;
 const crumb=!all()&&deadline(x)&&x.parent?'<small>'+esc(path(get(x.parent)))+'</small>':'';
 return `<article data-id="${x.id}" class="${f?'group':'item'}">
 <div class="row ${done?'done':''}">
 ${f?btn('fold',x.closed?'펼치기':'접기',icon('folder')+title+'<small>'+count+'</small>'+icon('down'),'fold '+(x.closed?'closed':''))+
 btn('reset','초기화',icon('reset'),'muted'):
 btn('check',done?'완료 해제':'완료',icon('check'),'box')+
 btn('edit','할 일 수정',title+info(x)+crumb,'label')}
 ${f&&all()?btn('add','하위 항목 추가',icon('plus'),'muted'):''}
 ${btn('edit','수정 및 이동','•••','more')}
 ${all()?btn('drag','순서 변경',icon('drag'),'handle'):''}
 </div>${f&&!x.closed?'<div class="children">'+(nested||btn('add','추가','+ 항목 추가'))+'</div>':''}</article>`;
}
function tree(parent){return children(parent).map(row).join('');}
function render(){
 document.documentElement.dataset.theme=state.theme;
 $('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
 const tasks=state.items.filter(x=>!isFolder(x)&&(all()||active(x)));
 const done=tasks.filter(checked).length, pct=Math.round(done*100/(tasks.length||1));
 const d=new Date(stamp(today));
 $('#hero').innerHTML=`<h2>${d.getUTCMonth()+1}월 ${d.getUTCDate()}일 ${days[weekday(today)]}요일</h2>
 <p>${all()?'전체':'오늘'} <strong>${done} / ${tasks.length}</strong> 완료</p><div class="track"><div style="width:${pct}%"></div></div>`;
 $('header button').innerHTML=icon('gear');
 for(const t of ['today','all']){
  const b=$('[data-act='+t+']');b.setAttribute('aria-pressed',tab===t);
  b.innerHTML=t==='all'?icon('folder')+'폴더':icon('calendar')+'오늘';
 }
 $('footer .primary').innerHTML=icon('plus')+'할 일 추가';
 $('footer button:last-child').innerHTML=icon('newFolder');
 const visible=x=>!state.hide||!checked(x);
 const deadlines=tasks.filter(x=>deadline(x)&&visible(x)).sort((a,b)=>stamp(due(a))-stamp(due(b)));
 const heading=(s,n)=>'<h3>'+s+' <em>'+n+'</em></h3>';
 $('#heading').innerHTML=all()?heading('전체 목록',tasks.length):heading('오늘 할 일',tasks.filter(x=>!deadline(x)&&visible(x)).length)+btn('hide','완료 항목 표시 전환',icon('eye')+(state.hide?'완료 보기':'완료 숨기기'));
 $('#list').innerHTML=(tree('')||'<p class="empty">'+(all()?'첫 할 일을 추가해 보세요.':'오늘 남은 할 일이 없어요.')+'</p>')+
 (!all()&&deadlines.length?heading('마감 일정',deadlines.length)+deadlines.map(x=>wrap(x)).join(''):'');
}
function update(){save();render();}

const dialog=$('dialog'), sheet=$('#sheet');
let draft,month;
function openSheet(title,content){
 sheet.innerHTML='<div class="top"><h2>'+title+'</h2>'+btn('close','닫기',icon('close'))+'</div>'+content;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function settings(){
 openSheet('설정','<h3>테마</h3><div class="themes">'+Object.entries(themes).map(([k,v])=>
 btn('theme',v,'<i data-theme="'+k+'"></i>'+v+(state.theme===k?icon('check'):''),state.theme===k?'selected':'')).join('')+
 '</div><h3>데이터 관리</h3>'+btn('export','내보내기',icon('download')+'JSON 내보내기','wide')+
 btn('import','불러오기',icon('upload')+'JSON 불러오기','wide'));
}
function edit(x){
 draft={...x};
 const f=isFolder(x), existing=get(x.id);
 const options=state.items.filter(t=>isFolder(t)&&!inside(t,x.id)).map(t=>
 `<option value="${t.id}" ${x.parent===t.id?'selected':''}>${esc(path(t))}</option>`).join('');
 openSheet((f?'폴더':'할 일')+(existing?' 수정':' 추가'),`
 <label>이름<input id="name" required value="${esc(x.name)}" placeholder="${f?'폴더 이름':'무엇을 해야 하나요?'}"></label>
 <label>위치<select id="parent"><option value="">최상위</option>${options}</select></label>
 ${f?'':'<div id="schedule"></div>'}
 <div class="actions">${existing?btn('delete','삭제','삭제','danger'):''}<button class="primary">${existing?'저장':'추가'}</button></div>`);
 month=x.date.slice(0,7)+'-01';
 if(!f)schedule();
 if(!existing)$('#name').focus();
}
function schedule(){
 const {mode,week,date}=draft;
 const on=mode!=='none', r=['weekly','cycle'].includes(mode), end=deadline(draft);
 const toggle=(k,s,v)=>`<button type="button" role="switch" aria-checked="${v}" data-act="${k}">${s}<i></i></button>`;
 let html=toggle('schedule','일정',on);
 if(on){
  html+='<div class="toggles">'+toggle('repeat','반복',r)+toggle('until','까지',end)+'</div>';
  if(r){
   html+=end?'<p>매주 마감할 요일을 선택하세요.</p>':'<div class="presets">'+['매일','평일','주말'].map(s=>btn('preset',s,s)).join('')+'</div>';
   html+='<div class="week">'+days.map((s,i)=>btn('day',s,s,week.includes(i)?'selected':'')).join('')+'</div>';
  }else{
   const [y,m]=month.split('-').map(Number);
   html+=`<p>${end?'마감일':'날짜'} · ${date}</p><div class="top">${btn('prev','이전 달','‹')}${y}년 ${m}월${btn('next','다음 달','›')}</div>
   <div class="week">${days.map(s=>'<span>'+s+'</span>').join('')}${'<i></i>'.repeat(weekday(month))}`;
   for(let day=month;day.slice(0,7)===month.slice(0,7);day=shift(day,1)){
    html+=btn('date',day,Number(day.slice(-2)),day===date?'selected':day===today?'current':'');
   }
   html+='</div>';
  }
 }
 $('#schedule').innerHTML=html;
}
sheet.onsubmit=e=>{
 e.preventDefault();
 const name=$('#name').value.trim();
 if(!name){$('#name').focus();return;}
 if(['weekly','cycle'].includes(draft.mode)&&!draft.week){alert('요일을 선택해 주세요.');return;}
 const old=get(draft.id);
 draft.name=name;draft.parent=$('#parent').value;
 if(old){
  if(old.mode!==draft.mode||old.date!==draft.date||old.week!==draft.week)draft.done='';
  Object.assign(old,draft);
 }else state.items.push(draft);
 for(let p=get(draft.parent);p;p=get(p.parent))p.closed=false;
 dialog.close();
 if(isFolder(draft)||!active(draft))tab='all';
 update();
};
function changeSchedule(a,b){
 let r=['weekly','cycle'].includes(draft.mode),end=deadline(draft);
 if(a==='schedule')draft.mode=draft.mode==='none'?'once':'none';
 if(a==='repeat'||a==='until'){
  if(a==='repeat')r=!r;else end=!end;
  draft.mode=r?(end?'cycle':'weekly'):(end?'due':'once');
  if(r&&!draft.week)draft.week=String(weekday(today));
  if(r&&end)draft.week=draft.week[0];
 }
 if(a==='preset')draft.week=({매일:'0123456',평일:'12345',주말:'06'})[b.textContent];
 if(a==='day'){
  const i=String(days.indexOf(b.textContent));
  draft.week=end?i:draft.week.includes(i)?draft.week.replace(i,''):[...draft.week,i].sort().join('');
 }
 if(a==='date')draft.date=b.title;
 if(a==='prev'&&month>'1000-01-01')month=shift(month,-1).slice(0,7)+'-01';
 if(a==='next'&&month<'9999-12-01')month=shift(month,31).slice(0,7)+'-01';
 schedule();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');
 if(!b)return;
 const a=b.dataset.act,x=get(b.closest('article')?.dataset.id);
 switch(a){
  case 'today':case 'all':tab=a;render();return;
  case 'hide':state.hide=!state.hide;break;
  case 'check':x.done=checked(x)?'':period(x);break;
  case 'fold':x.closed=!x.closed;break;
  case 'reset':
   if(!confirm('하위 폴더를 포함해 모든 체크를 해제할까요?'))return;
   for(const t of state.items)if(inside(t,x.id))t.done='';
   break;
  case 'edit':return edit(x);
  case 'task':case 'folder':return edit(make('','',a,all()||a==='folder'?'none':'once'));
  case 'add':return openSheet('폴더 안에 추가',btn('subtask','할 일 추가','할 일 추가','wide')+btn('subfolder','폴더 추가','폴더 추가','wide')+'<input type="hidden" id="dest" value="'+x.id+'">');
  case 'subtask':case 'subfolder':return edit(make('',$('#dest').value,a.slice(3)));
  case 'delete':
   if(!confirm(isFolder(draft)?'폴더와 그 안의 모든 항목을 삭제할까요?':'이 할 일을 삭제할까요?'))return;
   state.items=state.items.filter(t=>!inside(t,draft.id));dialog.close();break;
  case 'close':return dialog.close();
  case 'settings':return settings();
  case 'theme':state.theme=Object.keys(themes).find(k=>themes[k]===b.title);settings();break;
  case 'export':{
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
   link.download='아맞다-'+today+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return;
  }
  case 'import':return $('#file').click();
  case 'drag':return;
  default:return changeSchedule(a,b);
 }
 update();
});
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 let data;
 try{data=validate(JSON.parse(await file.text()));}
 catch{alert('올바른 아맞다 백업 파일이 아닙니다.');return;}
 if(!confirm('현재 목록과 설정을 백업 데이터로 덮어쓸까요?'))return;
 try{localStorage.setItem(storage,JSON.stringify(data));}
 catch{alert('저장 공간을 확인해 주세요. 기존 데이터를 유지합니다.');return;}
 state=data;blocked=false;dialog.close();tab='all';render();toast('불러왔습니다.');
};
// 핸들만 터치 스크롤을 막고 같은 부모의 형제 사이에 삽입할 위치를 표시한다.
let drag;
$('#list').onpointerdown=e=>{
 const handle=e.target.closest('.handle');
 if(!handle||!e.isPrimary||e.button!==0||drag)return;
 handle.setPointerCapture(e.pointerId);
 const el=handle.closest('article'),rect=el.getBoundingClientRect();
 const ghost=el.firstElementChild.cloneNode(true);
 ghost.classList.add('ghost');
 Object.assign(ghost.style,{left:rect.left+'px',width:rect.width+'px'});
 document.body.append(ghost);
 drag={el,ghost,id:e.pointerId,y:e.clientY,offset:e.clientY-rect.top};
 el.classList.add('moving');dragFrame();
};
function dragFrame(){
 if(!drag)return;
 const {el,ghost,y,offset}=drag;
 ghost.style.top=y-offset+'px';
 if(y<55||y>innerHeight-100)window.scrollBy(0,y<55?-8:8);
 const siblings=[...el.parentElement.children].filter(t=>t!==el);
 drag.before=siblings.find(t=>{const r=t.getBoundingClientRect();return y<r.top+r.height/2;});
 drag.marker?.classList.remove('before','after');
 drag.marker=drag.before||siblings.at(-1);
 drag.marker?.classList.add(drag.before?'before':'after');
 drag.frame=requestAnimationFrame(dragFrame);
}
document.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)drag.y=e.clientY;});
function finish(e){
 if(!drag||e&&drag.id!==e.pointerId)return;
 const {el,ghost,before,frame}=drag;
 cancelAnimationFrame(frame);ghost.remove();drag=null;
 if(e?.type==='pointerup'){
  const x=get(el.dataset.id);
  state.items.splice(state.items.indexOf(x),1);
  state.items.splice(before?state.items.indexOf(get(before.dataset.id)):state.items.length,0,x);
  save();
 }
 render();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,finish);
window.addEventListener('blur',()=>finish());
// 모바일 절전 후 복귀와 자정 모두 처리한다.
let midnight;
function tick(){
 clearTimeout(midnight);
 const now=new Date();
 if(today!==key(now)){today=key(now);finish();render();}
 midnight=setTimeout(tick,new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)-now+50);
}
document.addEventListener('visibilitychange',tick);
window.addEventListener('pageshow',tick);
window.addEventListener('focus',tick);
update();tick();
