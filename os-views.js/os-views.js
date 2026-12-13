(() => {
  const labels={ru:['План','Доска','Календарь','Заметки'],en:['Plan','Board','Calendar','Notes'],az:['Plan','Lövhə','Təqvim','Qeydlər'],fr:['Plan','Tableau','Calendrier','Notes'],de:['Plan','Board','Kalender','Notizen'],ka:['გეგმა','დაფა','კალენდარი','ჩანაწერები'],tr:['Plan','Pano','Takvim','Notlar']};
  let currentView='planner', currentNote=null, searchText='';
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const allNotes=()=>S.knowledge||(S.knowledge=[]);
  const eq=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
  const newId=()=>crypto.randomUUID?crypto.randomUUID():'note-'+Date.now()+Math.random();
  const dateList=()=>Array.from({length:7},(_,i)=>addDays(weekStart,i));

  function css(){
    if(document.getElementById('os-style'))return;
    let s=document.createElement('style');s.id='os-style';s.textContent=
    '.os-tabs{display:flex;gap:7px;overflow:auto;padding:0 0 16px;margin-top:-10px}.os-tabs button{white-space:nowrap;padding:8px 14px}.os-tabs button.on{background:var(--accent-soft);border-color:var(--accent);color:var(--accent);font-weight:650}.os-view{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px 22px;min-height:320px}.os-view h2{font-size:17px;margin:0 0 5px}.os-lead{color:var(--muted);font-size:13px;margin:0 0 18px}.os-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.os-col{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px;min-height:180px}.os-col h3{font-size:14px;margin:0 0 10px;display:flex;justify-content:space-between}.os-card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:8px 0}.os-card p{white-space:pre-wrap;margin:0 0 8px}.os-card select{font-size:12px;padding:4px 6px;flex:1;min-width:0}.os-meta,.os-empty{color:var(--muted);font-size:13px}.os-day{padding:12px 0;border-top:1px solid var(--line)}.os-day h3{font-size:14px;margin:0 0 8px}.os-event{display:grid;grid-template-columns:105px 1fr auto;gap:10px;align-items:center;padding:7px 0}.os-time{color:var(--accent);font-size:13px}.os-vault{display:grid;grid-template-columns:minmax(190px,250px) minmax(0,1fr);gap:20px}.os-side{border-right:1px solid var(--line);padding-right:14px}.os-side input,.os-editor input{border:1px solid var(--line);margin:8px 0}.os-list{display:grid;gap:5px;margin-top:10px}.os-note-btn{width:100%;text-align:left;padding:8px}.os-note-btn.on{background:var(--accent-soft);border-color:var(--accent)}.os-editor textarea{border:1px solid var(--line);min-height:220px;margin-top:8px}.os-preview,.os-links{border-top:1px solid var(--line);padding-top:10px;margin-top:12px}.os-preview h3,.os-links h3{font-size:13px;color:var(--muted)}.os-wiki{border:0;background:none;color:var(--accent);text-decoration:underline;padding:0;cursor:pointer}.os-actions{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.os-render{overflow-wrap:anywhere;line-height:1.6}.os-render p{margin:6px 0}@media(max-width:760px){.os-board{grid-template-columns:1fr}.os-vault{grid-template-columns:1fr}.os-side{border-right:0;border-bottom:1px solid var(--line);padding-bottom:12px}.os-event{grid-template-columns:80px 1fr}.os-view{padding:16px}}';
    document.head.appendChild(s);
  }
  function mount(){
    css();
    let nav=document.getElementById('osTabs');
    if(!nav){nav=document.createElement('nav');nav.id='osTabs';nav.className='os-tabs';document.getElementById('header').insertAdjacentElement('afterend',nav);}
    let views=document.getElementById('osViews');
    if(!views){views=document.createElement('div');views.id='osViews';document.getElementById('days').insertAdjacentElement('afterend',views);views.innerHTML='<section id="osBoard" class="os-view" hidden></section><section id="osCalendar" class="os-view" hidden></section><section id="osVault" class="os-view" hidden></section>';}
    let ids=['planner','board','calendar','vault'],names=labels[P.lang]||labels.ru;
    nav.innerHTML=ids.map((v,i)=>'<button class="'+(currentView===v?'on':'')+'" data-os-tab="'+v+'">'+names[i]+'</button>').join('');
    let plan=currentView==='planner';document.querySelector('.top').hidden=!plan;document.getElementById('days').hidden=!plan;
    document.getElementById('osBoard').hidden=currentView!=='board';document.getElementById('osCalendar').hidden=currentView!=='calendar';document.getElementById('osVault').hidden=currentView!=='vault';
    if(currentView==='board')board();if(currentView==='calendar')calendar();if(currentView==='vault')vault();
  }
  function board(){
    let cols=[['planned','В плане'],['doing','В работе'],['done','Готово']],items={planned:[],doing:[],done:[]};
    dateList().forEach(date=>(S.days[date]?.tasks||[]).forEach((task,index)=>{if(!task.t||!task.t.trim())return;let status=task.done?'done':task.status==='doing'?'doing':'planned';items[status].push({date,index,task});}));
    let out='<h2>Доска недели</h2><p class="os-lead">Изменение статуса и приоритета обновляет ту же задачу в недельном плане.</p><div class="os-board">';
    cols.forEach(col=>{out+='<section class="os-col"><h3>'+col[1]+' <span class="os-meta">'+items[col[0]].length+'</span></h3>';if(!items[col[0]].length)out+='<p class="os-empty">Пока пусто</p>';
      items[col[0]].forEach(x=>{out+='<article class="os-card"><p>'+esc(x.task.t)+'</p><div class="os-meta">'+esc(fmt(x.date,{day:'numeric',month:'short'}))+'</div><div class="row"><select data-board="status" data-date="'+x.date+'" data-index="'+x.index+'"><option value="planned" '+(col[0]==='planned'?'selected':'')+'>В плане</option><option value="doing" '+(col[0]==='doing'?'selected':'')+'>В работе</option><option value="done" '+(col[0]==='done'?'selected':'')+'>Готово</option></select><select data-board="priority" data-date="'+x.date+'" data-index="'+x.index+'"><option value="low" '+(x.task.priority==='low'?'selected':'')+'>Низкий</option><option value="normal" '+(!x.task.priority||x.task.priority==='normal'?'selected':'')+'>Обычный</option><option value="high" '+(x.task.priority==='high'?'selected':'')+'>Высокий</option></select></div></article>';});
      out+='</section>';});
    document.getElementById('osBoard').innerHTML=out+'</div>';
  }
  function calendar(){
    let out='<h2>Календарь недели</h2><p class="os-lead">Повестка из расписания и сроков. Экспорт .ics можно импортировать в Google Calendar.</p>';
    dateList().forEach(date=>{let ev=(S.days[date]?.events||[]).slice().sort((a,b)=>(a.time||'').localeCompare(b.time||'')),due=(S.deadlines||[]).filter(x=>date>=x.date&&date<=(x.end||x.date));out+='<section class="os-day"><h3>'+esc(fmt(date,{weekday:'long',day:'numeric',month:'long'}))+'</h3>';
      due.forEach(x=>out+='<div class="os-event"><span class="os-time">Срок</span><span>'+esc(x.title)+'</span></div>');
      ev.forEach(x=>out+='<div class="os-event"><span class="os-time">'+esc(x.time||'Без времени')+(x.end?'–'+esc(x.end):'')+'</span><span>'+esc(x.t||'Событие')+'</span></div>');
      if(!ev.length&&!due.length)out+='<div class="os-empty">Нет запланированных событий</div>';
      if(ev.some(x=>x.time))out+='<button data-os-ics="'+date+'">Экспорт дня в Google Calendar (.ics)</button>';out+='</section>';});
    document.getElementById('osCalendar').innerHTML=out;
  }
  function links(body){return Array.from(String(body||'').matchAll(/\[\[([^\]]+)\]\]/g),x=>x[1].trim()).filter(Boolean);}
  function preview(body){
    return String(body||'').split(/\r?\n/).map(line=>{let safe=esc(line).replace(/\[\[([^\]]+)\]\]/g,'<button class="os-wiki" data-os-link="$1">$1</button>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
      if(line.startsWith('## '))return '<h3>'+safe.slice(3)+'</h3>';if(line.startsWith('# '))return '<h2>'+safe.slice(2)+'</h2>';return line?'<p>'+safe+'</p>':'<br>';}).join('');
  }
  function vault(){
    let list=allNotes().slice().sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')),found=list.filter(n=>(n.title+' '+(n.tags||[]).join(' ')+' '+(n.body||'')).toLowerCase().includes(searchText.toLowerCase()));
    let note=allNotes().find(n=>n.id===currentNote);if(!note&&list.length)note=list[0];if(note)currentNote=note.id;
    let out='<h2>База знаний</h2><p class="os-lead">Markdown-страницы, теги, ежедневные заметки и ссылки [[между страницами]] с обратными ссылками.</p><div class="os-vault"><aside class="os-side"><input type="search" data-os-search placeholder="Поиск заметок" value="'+esc(searchText)+'"><div class="os-actions"><button data-os-new>+ Заметка</button><button data-os-daily>+ Сегодня</button></div><div class="os-list">';
    found.forEach(n=>out+='<button class="os-note-btn '+(note&&note.id===n.id?'on':'')+'" data-os-open="'+n.id+'">'+esc(n.title)+'<small class="os-meta"><br>'+esc((n.tags||[]).map(x=>'#'+x).join(' '))+'</small></button>');
    out+='</div></aside>';
    if(!note)out+='<p class="os-empty">Создай страницу проекта, цели или конспекта.</p></div>';
    else {
      let back=allNotes().filter(n=>n.id!==note.id&&links(n.body).some(x=>eq(x,note.title)));
      out+='<article class="os-editor"><input class="title" data-os-field="title" data-id="'+note.id+'" value="'+esc(note.title)+'" placeholder="Название"><input data-os-field="tags" data-id="'+note.id+'" value="'+esc((note.tags||[]).join(', '))+'" placeholder="Теги через запятую"><textarea data-os-field="body" data-id="'+note.id+'" placeholder="Markdown; для связи используй [[Название заметки]]">'+esc(note.body||'')+'</textarea><div class="os-actions"><button data-os-export="'+note.id+'">Скачать .md</button><span class="os-meta">Локальная заметка</span></div><section class="os-preview"><h3>Предпросмотр</h3><div id="osPreview" class="os-render">'+preview(note.body)+'</div></section><section class="os-links"><h3>Обратные ссылки</h3>';
      if(back.length)back.forEach(n=>out+='<button data-os-open="'+n.id+'">'+esc(n.title)+'</button>');else out+='<span class="os-meta">Пока нет входящих ссылок</span>';out+='</section></article></div>';
    }
    document.getElementById('osVault').innerHTML=out;
  }
  function createNote(title,body){
    let n={id:newId(),title:title,body:body||'',tags:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};allNotes().push(n);currentNote=n.id;searchText='';save();renderApp();
  }
  const oldRender=renderApp;
  renderApp=function(){oldRender();if(me&&S){allNotes();mount();}};
  document.addEventListener('click',e=>{
    let tab=e.target.closest('[data-os-tab]');if(tab){currentView=tab.dataset.osTab;renderApp();return;}
    let open=e.target.closest('[data-os-open]');if(open){currentNote=open.dataset.osOpen;renderApp();return;}
    let wiki=e.target.closest('[data-os-link]');if(wiki){let title=wiki.dataset.osLink,n=allNotes().find(x=>eq(x.title,title));if(n){currentNote=n.id;currentView='vault';renderApp();}else createNote(title,'# '+title+'\n\n');return;}
    if(e.target.closest('[data-os-new]')){let title='Новая заметка',i=2;while(allNotes().some(n=>eq(n.title,title)))title='Новая заметка '+i++;createNote(title,'');return;}
    if(e.target.closest('[data-os-daily]')){let title=todayKey(),n=allNotes().find(x=>x.title===title);if(n){currentNote=n.id;currentView='vault';renderApp();}else createNote(title,'# '+title+'\n\n## Главное за день\n\n## Заметки\n\n');return;}
    let ics=e.target.closest('[data-os-ics]');if(ics){exportICS(ics.dataset.osIcs);return;}
    let dl=e.target.closest('[data-os-export]');if(dl){let n=allNotes().find(x=>x.id===dl.dataset.osExport);if(n){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['# '+n.title+'\n\n'+(n.body||'')+'\n'],{type:'text/markdown'}));a.download=n.title.replace(/[^a-z0-9-_]+/gi,'_')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}return;}
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('[data-os-search]')){searchText=e.target.value;let list=document.querySelector('.os-list');if(list)list.innerHTML=allNotes().filter(n=>(n.title+' '+(n.tags||[]).join(' ')+' '+(n.body||'')).toLowerCase().includes(searchText.toLowerCase())).map(n=>'<button class="os-note-btn '+(n.id===currentNote?'on':'')+'" data-os-open="'+n.id+'">'+esc(n.title)+'<small><br>'+esc((n.tags||[]).map(x=>'#'+x).join(' '))+'</small></button>').join('')||'<span class="os-empty">Нет совпадений</span>';}
    if(e.target.matches('[data-os-field]')){let n=allNotes().find(x=>x.id===e.target.dataset.id);if(!n)return;let f=e.target.dataset.osField;if(f==='title')n.title=e.target.value.trimStart();if(f==='body')n.body=e.target.value;if(f==='tags')n.tags=e.target.value.split(',').map(x=>x.trim()).filter(Boolean);n.updatedAt=new Date().toISOString();save();if(f==='body'){let p=document.getElementById('osPreview');if(p)p.innerHTML=preview(n.body);}}
  });
  document.addEventListener('change',e=>{
    let el=e.target;if(!el.matches('[data-board]'))return;let task=S.days[el.dataset.date]?.tasks?.[Number(el.dataset.index)];if(!task)return;
    if(el.dataset.board==='status'){task.status=el.value;task.done=el.value==='done';}else task.priority=el.value;save();renderApp();
  });
  if(me&&S)renderApp();
})();
