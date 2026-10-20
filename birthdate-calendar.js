(() => {
 const input=document.getElementById('birthDateDisplay');
 const shell=input.closest('.birthdate-picker-shell');
 const calendar=document.createElement('div');
 calendar.className='mho-calendar'; calendar.hidden=true;
 calendar.setAttribute('role','dialog');
 const ru=()=>document.documentElement.lang==='ru';
 calendar.setAttribute('aria-label',ru()?'Дата рождения':'Data nașterii');
 const trigger=document.createElement('button'); trigger.type='button';trigger.className='mho-calendar-trigger';
 trigger.setAttribute('aria-label',ru()?'Открыть календарь':'Deschide calendarul');
 trigger.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>';
 shell.append(trigger,calendar); input.setAttribute('inputmode','numeric');input.setAttribute('aria-haspopup','dialog');input.setAttribute('aria-expanded','false');
 let view=new Date(),chosen='',opener=input;
 function close(){calendar.hidden=true;input.setAttribute('aria-expanded','false');trigger.setAttribute('aria-expanded','false');}
 function commit(date){const iso=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');input.value=iso.split('-').reverse().join('.');input.dispatchEvent(new Event('change',{bubbles:true}));chosen=iso;close();opener.focus({preventScroll:true});}
 function render(){
  const locale=ru()?'ru-RU':'ro-RO',year=view.getFullYear(),month=view.getMonth();
  calendar.replaceChildren();
  const head=document.createElement('div');head.className='mho-calendar-head';
  const label=document.createElement('strong');label.textContent=new Intl.DateTimeFormat(locale,{month:'long'}).format(view);
  const yearInput=document.createElement('input');yearInput.type='number';yearInput.min='1900';yearInput.max=String(new Date().getFullYear());yearInput.value=year;yearInput.className='mho-calendar-year';yearInput.id='mhoCalendarYear';yearInput.setAttribute('aria-label',ru()?'Год':'An');yearInput.addEventListener('input',()=>{const y=Number(yearInput.value);if(yearInput.value.length===4&&y>=1900&&y<=new Date().getFullYear()){view=new Date(y,month,1);render();}});
  head.append(label,yearInput);
  for(const [delta,text,name] of [[-1,'‹',ru()?'Предыдущий месяц':'Luna precedentă'],[1,'›',ru()?'Следующий месяц':'Luna următoare']]){const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',name);b.addEventListener('click',()=>{view=new Date(year,month+delta,1);render();});head.append(b);}
  calendar.append(head);
  const grid=document.createElement('div');grid.className='mho-calendar-grid';
  for(let i=0;i<7;i++){const d=document.createElement('span');d.className='mho-weekday';d.textContent=new Intl.DateTimeFormat(locale,{weekday:'short'}).format(new Date(2024,0,1+i));grid.append(d);}
  const offset=(new Date(year,month,1).getDay()+6)%7;
  for(let i=0;i<42;i++){const date=new Date(year,month,i-offset+1),button=document.createElement('button');button.type='button';button.textContent=date.getDate();const iso=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');button.className='mho-day'+(date.getMonth()!==month?' outside':'')+(iso===chosen?' selected':'');button.setAttribute('aria-label',new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(date));if(iso===chosen)button.setAttribute('aria-pressed','true');const today=new Date();today.setHours(23,59,59,999);button.disabled=date>today;button.addEventListener('click',()=>commit(date));grid.append(button);}
  calendar.append(grid);
  const foot=document.createElement('div');foot.className='mho-calendar-foot';
  for(const [label,action] of [[ru()?'Очистить':'Șterge',()=>{input.value='';input.dispatchEvent(new Event('change',{bubbles:true}));close();}],[ru()?'Закрыть':'Închide',close]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);foot.append(b);}calendar.append(foot);
 }
 function open(source){opener=source;chosen=document.getElementById('birthDate').value;view=chosen?new Date(chosen+'T12:00:00'):new Date();view.setDate(1);render();calendar.hidden=false;input.setAttribute('aria-expanded','true');trigger.setAttribute('aria-expanded','true');}
 trigger.addEventListener('click',()=>calendar.hidden?open(trigger):close());input.addEventListener('click',()=>{if(calendar.hidden)open(input);});
 document.addEventListener('click',e=>{if(!e.composedPath().includes(shell))close();});
 calendar.addEventListener('keydown',e=>{if(e.key==='Escape'){close();opener.focus({preventScroll:true});}});
 window.addEventListener('mho:language-change',()=>{if(!calendar.hidden)render();});
})();
