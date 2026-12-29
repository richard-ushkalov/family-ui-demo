'use strict';
const $=q=>document.querySelector(q);
const phone=$('#phone'),view=$('#view'),overlay=$('#overlay'),sheet=$('#sheet');
const paths={
 arrow:'<path d="m9 7 5 5-5 5"/>',
 avatar:'<circle cx="12" cy="12" r="10.5"/><circle cx="12" cy="10" r="3.7"/><path d="M4.6 19.3c1.7-6 13-6 14.8 0"/>',
 search:'<circle cx="10.5" cy="10.5" r="8.5"/><path d="m17 17 6 6"/>',
 bell:'<g transform="rotate(19 12 12)"><path d="M10 4c-6 2-4 7-6 10l-1 2q-1 2 2 2h14q3 0 1-3c-4-3 0-9-7-11V2h-3zM9 19a3 3 0 0 0 6 0"/></g><circle cx="19" cy="4" r="4" fill="#f85b44" stroke="none"/>',
 back:'<path d="m15 3-9 9 9 9"/>',
 thumb:'<path d="M3 9h4v12H3zM10 21V9l3-7q3-1 3 2v5h5q2 0 1.5 3l-1 6q-.6 3-4 3z"/>',
 send:'<path fill="currentColor" stroke="none" d="M1 1 23 12 1 23l3-9 8-1v-2l-8-1Z"/>',
 erase:'<path d="M9 4h13v16H9l-8-8zM11 9l6 6m-6 0 6-6"/>',
 world:'<circle cx="12" cy="12" r="11"/><ellipse cx="12" cy="12" rx="5" ry="11"/><path d="M12 1v22M1 12h22M3 6q9 4 18 0M3 18q9-4 18 0"/>',
 mic:'<rect x="8" y="1" width="8" height="14" rx="4"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v4m-3 0h6"/>',
 shift:'<path fill="currentColor" d="M2 14 12 3l10 11h-5v6H7v-6Z"/>'
};
const icon=(name,w=1.7)=>`<svg class="${name}Icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let current='',generation=0,toastTimer,origin='home',familyY=0;
const pause=(ms,fn)=>{const ticket=generation;setTimeout(()=>{if(ticket===generation)fn()},ms)};
function hideSheet(){overlay.hidden=true}
function modal(title,body='',actions=''){
 sheet.innerHTML=`<h2 id="sheetTitle">${escapeHtml(title)}</h2>${body?'<p>'+escapeHtml(body)+'</p>':''}${actions}<button data-act="dismiss">Закрыть</button>`;
 overlay.hidden=false;sheet.querySelector('button').focus({preventScroll:true});
}
function toast(text,ms=2000){
 const t=$('#toast');clearTimeout(toastTimer);
 t.innerHTML='<button data-act="hide" aria-label="Закрыть">×</button>'+escapeHtml(text);t.hidden=false;
 toastTimer=setTimeout(()=>t.hidden=true,ms)
}
const route=(name,title)=>`<button data-go="${name}">${title}</button>`;
const info=(title,body=title)=>`<button data-info="${title}">${body}</button>`;
const shortcuts=()=>route('home','Главная')+route('chat','Помощник')+route('family','Семья и дети')+route('child','Карточка ребёнка');
function render(name,markup,animated=false){
 hideSheet();$('#toast').hidden=true;current=name;generation++;
 const dark=['home','chat'].includes(name);
 phone.classList.toggle('dark',dark);$('meta[name=theme-color]').content=dark?(name==='home'?'#051944':'#192f7f'):'#fcfdfc';
 document.querySelectorAll('#jump button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.go===name));
 const old=view.lastElementChild;
 if(old){old.inert=true;old.setAttribute('aria-hidden','true');old.style.pointerEvents='none'}
 const page=document.createElement('section');page.className='screen '+name+(animated?' enter':'');page.innerHTML=markup;
 view.append(page);
 for(const child of [...view.children])if(child!==page&&(child!==old||!animated))child.remove();
 if(old&&animated)setTimeout(()=>old.remove(),350);
 return page
}
let profile={...DEMO.profile};
let demoCode=String(DEMO.demoCode);
let unlocked=false,progress=0,installEvent=null;
const fromDisk=location.protocol==='file:';
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
window.addEventListener('appinstalled',()=>{installEvent=null;hideSheet();toast('Приложение установлено')});
function installApp(){
 if(installEvent){installEvent.prompt();installEvent=null;hideSheet();return}
 modal('Установка на Android',fromDisk?'Для установки откройте опубликованную страницу в Chrome.':'В Chrome откройте меню ⋮ и выберите «Добавить на главный экран» → «Установить». Перед первым запуском подключитесь к интернету.')
}
function offline(){
 unlocked=false;
 render('launch',`<div class="offline"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M5 22q5-5 10-7m10-3q17-4 34 10M13 32q6-6 13-7m14 0 11 7M21 42q10-9 22 0M9 7l47 49"/><circle cx="32" cy="51" r="2"/></svg><h1>Не удалось войти</h1><p>Нет подключения к интернету. Проверьте сеть и попробуйте ещё раз.</p><button class="primary" data-act="retryLogin">Повторить</button></div>`)
}
async function available(){
 if(!navigator.onLine)return false;
 if(fromDisk)return true;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),5500);
 try{
  const response=await fetch('./online.json',{cache:'no-store',credentials:'omit',signal:controller.signal});
  return response.ok&&(await response.json()).online===true
 }catch{return false}finally{clearTimeout(timeout)}
}
function launch(){
 unlocked=false;progress=0;answered=false;draft='';origin='home';familyY=0;selected=0;
 if(!navigator.onLine)return offline();
 render('launch',`<div class="login scroll">
 <div class="who"><img width="66" height="66" src="assets/icon-192.png" alt=""><h1>${escapeHtml(profile.name)}</h1><p>Демонстрационный профиль</p></div>
 <div class="challenge"><h2>Введите демо-код <strong>${escapeHtml(demoCode)}</strong></h2>
 <div class="indicators" aria-live="polite"></div><p id="feedback" role="status">Используйте только код с экрана</p></div>
 <div class="digits">${'123456789'.split('').map(digitButton).join('')}<button data-act="clearCode" aria-label="Сбросить код">Сброс</button>${digitButton('0')}<button data-act="eraseDigit" aria-label="Стереть">⌫</button></div>
 <button class="light" data-act="demoEnter">Войти с демо-кодом</button>
 </div>`);
 clearCode()
 const ticket=generation;
 if(!fromDisk)available().then(ok=>{if(!ok&&ticket===generation)offline()})
}
function digitButton(d){return '<button data-digit="'+d+'">'+d+'</button>'}
function paint(){
 const row=$('.indicators');if(!row)return;
 row.innerHTML=Array.from(demoCode,(_,i)=>'<i class="'+(i<progress?'on':'')+'"></i>').join('');
 row.setAttribute('aria-label','Введено '+progress+' из '+demoCode.length)
}
function clearCode(){progress=0;paint();if($('#feedback'))$('#feedback').textContent='Используйте только код с экрана'}
// The keypad retains only the number of matching steps. No credential field or transmitted digits.
function step(d){
 if(progress>=demoCode.length||!$('.login'))return;
 if(d!==demoCode[progress]){clearCode();$('#feedback').textContent='Попробуйте снова · '+demoCode;return}
 $('#feedback').textContent='';progress++;paint();if(progress===demoCode.length)enterDemo()
}
async function enterDemo(){
 const panel=$('.login');if(!panel||panel.inert)return;
 panel.inert=true;progress=demoCode.length;paint();$('#feedback').textContent='Проверяем подключение…';
 const ticket=generation;
 const ok=await available();
 if(ticket!==generation)return;
 if(!ok)return offline();
 unlocked=true;home(true)
}
window.addEventListener('offline',offline);
const docs=[['Паспорт','assets/passport.png'],['Права','assets/car.png'],['Полис ОМС','assets/health.png'],['Все','assets/all.png']];
const services=[['Здоровье','assets/heart.png'],['Авто','assets/auto.png'],['Госключ','assets/key.png'],['Другие','assets/more.png']];
const stories=[['С Новым годом!','assets/story1.png'],['Доступ к важным сайтам','assets/story2.png'],['Защита близких от взлома','assets/story3.png'],['Оформите налоговый вычет','']];
function tiles(items){
 return items.map(([name,src])=>{
 const img='<img src="'+src+'" alt="">';
 const content=(items===services?'<span class="tileicon">'+img+'</span>':img)+name;
 return name==='Все'?route('family',content):info(name,content)
 }).join('')
}
function home(animate=false){
 render('home',`<header class="top">
 <button data-act="menu">${icon('avatar',1.45)}<span class="userName">${escapeHtml(profile.name)}</span> ${icon('arrow',2.4)}</button>
 <button data-go="chat" aria-label="Поиск">${icon('search',1.9)}</button>
 <button aria-label="Уведомления" data-act="alerts">${icon('bell',1.5)}</button>
 <button data-go="data" aria-label="Настройки">•••</button>
 </header>
 <div class="scroll">
 <div class="topics horizontal">${topics.map((t,i)=>DEMO.topics[i]==='Семья и дети'?route('family',escapeHtml(t)):info(escapeHtml(t))).join('')}${route('data','Данные')}</div>
 <div class="stories horizontal">${stories.map(([title,img],i)=>`<button data-story="${i}" aria-label="${title}">${i===3?'<span class="partial">Оформите<br>налоговый<br>вычет</span>':'<img alt="" src="'+img+'">'}</button>`).join('')}</div>
 <button class="balance" data-act="payments"><b>${escapeHtml(profile.balance)}</b>${escapeHtml(profile.vehicles)}</button>
 <div class="home-content">
 <section class="block"><h2>Документы для предъявления</h2><div class="tiles">${tiles(docs)}</div></section>
 <section class="block service"><h2>Сервисы и приложения</h2><div class="tiles">${tiles(services)}</div></section>
 <p class="note">Уведомления и статусы заявлений теперь в колокольчике сверху</p>
 </div></div>
 <nav class="tabs">
 ${route('home','<img alt="" src="assets/home.png">главная')}
 <button data-act="services"><img alt="" src="assets/services.png">услуги</button>
 ${route('chat','<img class="robot" alt="Помощник" src="assets/max.png">')}
 <button data-act="payments"><img alt="" src="assets/wallet.png">платежи</button>
 ${route('family','<img alt="" src="assets/docs.png">документы')}
 </nav>`,animate)
}
/* Local scripted dialogue. No account, storage or network. */
let answered=false,query='Семья и дети',draft='',gpt=true;
function stars(){
 const stars=[[56,207,12],[202,234,16],[55,265,14],[25,240,12],[285,205,8],[340,249,18],[62,245,8],[227,316,10],[35,291,9],[158,471,14],[340,461,15],[337,367,11],[320,359,7],[350,152,8],[138,144,14],[47,410,17],[290,317,10]];
 return `<svg class="backdrop" viewBox="0 0 392 871" preserveAspectRatio="xMidYMin" aria-hidden="true"><defs><path id="star" d="M0 -10Q0 0 10 0Q0 0 0 10Q0 0 -10 0Q0 0 0 -10" fill="#d2e8ff"/></defs>${stars.map(([x,y,r],i)=>`<use href="#star" transform="translate(${x},${y}) rotate(${i%3?45:0}) scale(${r/10})" opacity="${i%2?.62:1}"/>${i%3===1?'<use href="#star" transform="translate('+x+','+y+') scale('+r/10+')" opacity=".6"/>':''}`).join('')}${[[100,327],[171,380],[317,299],[130,213],[316,217],[53,200],[63,215]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${4-i*.45}" fill="#bdd8fc"/>`).join('')}</svg>`
}
function chathead(loading){
 return `<header class="chatbar"><button data-go="home" aria-label="Назад">${icon('back',2)}</button><span>${loading?'<i class="spinner"></i>Соединение...':'Помощник'}</span><button data-act="about" aria-label="О роботе"><img src="assets/bot.png" alt=""></button></header>`
}
const compose=`<div class="compose"><div class="field"><input type="text" inputmode="text" enterkeyhint="send" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="160" placeholder="Введите запрос..." aria-label="Запрос помощнику"><button data-act="send" aria-label="Отправить">${icon('send')}</button></div></div>`;
const reactions=`<button data-act="vote" aria-label="Полезно" aria-pressed="false">${icon('thumb')}</button><button data-act="vote" aria-label="Не помогло" aria-pressed="false">${icon('thumb')}</button>`;
function historyHTML(){
 return `<div class="row ask"><div class="bubble">Онлайн-выписка</div></div>
 <div class="row"><div class="bubble"><p>Вот что я могу предложить <span>по онлайн-выписке</span> из Единого государственного реестра недвижимости (ЕГРН)</p><p>Онлайн-выписка доступна только по объектам, правообладателем которых вы являетесь. Она придёт в личный кабинет бесплатно</p><p>В выписке не будет планов и схем. Чтобы их получить, <span>подайте другое заявление</span></p></div></div>
 <div class="row ask"><div class="bubble">Получить выписку</div></div>
 <div class="row react"><div class="bubble"><p><b>Сведения о недвижимости не найдены</b></p><p>Обратитесь в <span>Росреестр</span></p></div>${reactions}</div>
 ${answered?'':'<div class="row options"><button data-act="retry">Попробовать снова</button></div>'}
 <div class="day">сегодня</div>
 <div class="row ${answered?'':'react'}"><div class="bubble" style="max-width:${answered?'91%':'73%'}">${escapeHtml(greeting)}</div>${answered?'':reactions}</div>
 ${answered?`<div class="row ask"><div class="bubble">${escapeHtml(query)}</div></div>
 <div class="row react"><div class="bubble">Что вас интересует?</div>${reactions}</div>
 <div class="row options"><button data-go="family">Раздел «Семья и дети»</button><button data-act="problem">Проблема с данными</button><button data-act="missing">Нет нужного ответа</button></div>`:''}`
}
function lastMessage(){
 const log=$('.chatlog');if(log)log.scrollTop=log.scrollHeight
}
function chat(loading=false){
 if(loading){
  const c=render('chat',chathead(true)+'<div class="scroll"></div>'+compose,true);
  c.classList.add('connecting');pause(460,()=>chat());return
 }
 const page=render('chat',stars()+chathead(false)+`
 <div class="gpt"><button data-act="about">GPT-версия<i>i</i></button><button role="switch" aria-label="GPT-версия" aria-checked="${gpt}" data-act="gpt" class="switch"><img src="assets/gpt.png" alt=""></button></div>
 <div class="scroll chatlog">${historyHTML()}</div>
 ${compose}`);
 const input=page.querySelector('input');input.value=draft;
 input.addEventListener('input',()=>{draft=input.value});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();send()}});
 lastMessage();pause(100,lastMessage)
}
function send(){
 const input=$('.field input');if(!input||!$('.chatlog'))return;
 query=input.value.trim()||'Семья и дети';draft='';input.value='';answered=true;
 input.blur();
 const log=$('.chatlog');
 log.insertAdjacentHTML('beforeend','<div class="row ask"><div class="bubble">'+escapeHtml(query)+'</div></div>');lastMessage();
 pause(320,()=>{log.innerHTML=historyHTML();lastMessage()})
}
/* Document views */
const bar=title=>`<header class="webbar"><span>${title}</span><button data-act="closeweb">закрыть</button></header>`;
const skeleton='<div class="panel skeleton"><div class="cardhead"><i></i><i></i></div><div class="cardbody"><i></i><i></i><i></i></div></div>';
const label=(title,value)=>`<p>${title}</p>${value}`;
const card=(title,value,action='')=>`<${action?'button':'div'} class="panel" ${action}><div class="cardhead"><h3>${title}</h3>${action?icon('arrow',2):''}</div><div class="cardbody">${value}</div></${action?'button':'div'}>`;
const storageKey='family-demo:children:v1';
const settingsKey='family-demo:settings:v2';
const defaults=JSON.stringify({...DEMO,children:undefined});
let children=DEMO.children.slice(),selected=0,editing=-1;
const show=value=>escapeHtml(value||'Нет данных');
const fields={name:'Фамилия и имя',patronymic:'Отчество',date:'Дата рождения',birth:'Свидетельство о рождении',issue:'Дата выдачи свидетельства о рождении',snils:'СНИЛС',inn:'ИНН',paternity:'Свидетельство об отцовстве',paternityIssue:'Дата выдачи свидетельства об отцовстве',address:'Адрес регистрации'};
const profileFields={name:'Имя в профиле',balance:'Начисления',vehicles:'Транспорт',notifications:'Уведомления',familyStatus:'Статус многодетной семьи'};
let greeting=DEMO.greeting,topics=DEMO.topics.slice();
try{
 const saved=JSON.parse(localStorage.getItem(storageKey));
 if(saved?.source===JSON.stringify(DEMO.children)&&Array.isArray(saved.children)&&saved.children.every(c=>typeof c?.name==='string'))children=saved.children
 const settings=JSON.parse(localStorage.getItem(settingsKey));
 if(settings?.source===defaults){
  for(const key of Object.keys(profileFields))if(typeof settings.profile?.[key]==='string')profile[key]=settings.profile[key];
  if(/^\d{4}$/.test(settings.code))demoCode=settings.code;
  if(typeof settings.greeting==='string')greeting=settings.greeting;
  if(Array.isArray(settings.topics)&&settings.topics.length===DEMO.topics.length&&settings.topics.every(t=>typeof t==='string'))topics=settings.topics;
 }
}catch{}
function persist(){
 try{
  localStorage.setItem(storageKey,JSON.stringify({source:JSON.stringify(DEMO.children),children}));
  localStorage.setItem(settingsKey,JSON.stringify({source:defaults,profile,code:demoCode,greeting,topics}));
  return true
 }catch{return false}
}
function records(c){
 return [['Свидетельство о рождении',c.birth,c.issue],['СНИЛС',c.snils],['ИНН',c.inn],['Свидетельство об отцовстве',c.paternity,c.paternityIssue]]
}
function dataScreen(){
 const y=current==='data'?$('.hub')?.scrollTop||0:0;
 const row=(action,title,subtitle='')=>`<button ${action}><span>${escapeHtml(title)}${subtitle?'<small>'+escapeHtml(subtitle)+'</small>':''}</span>${icon('arrow',2)}</button>`;
 const page=render('data',`<header class="webbar"><button data-go="home">Готово</button></header>
 <div class="scroll web hub">
 <h1>Данные</h1>
 <p>Настройки демо сохраняются в этом браузере. Используйте вымышленные сведения.</p>
 <div class="panel">
 ${row('data-group="account"','Профиль и вход',profile.name+' · Демо-код '+demoCode)}
 ${row('data-group="content"','Главная и чат','Пункты меню и приветствие')}
 </div>
 <h2>Дети <span>${children.length}</span></h2>
 <div class="panel">
 ${children.map((c,i)=>row('data-change="'+i+'"',c.name,c.date)).join('')}
 <button class="link" data-act="add"><span>＋ Добавить ребёнка</span></button>
 </div>
 <button class="link previewKids" data-act="preview">Посмотреть раздел «Семья и дети»</button>
 <div class="panel">
 ${!matchMedia('(display-mode:standalone)').matches?row('data-act="install"','Установить на Android'):''}
 ${row('data-act="reset"','Вернуть исходные данные')}
 ${row('data-go="launch"','Выйти из демо')}
 </div></div>`);
 page.querySelector('.hub').scrollTop=y
}
function editSettings(group){
 const account=group==='account';
 const field=(key,label,value,attributes='maxlength="90"')=>`<label>${label}<input name="${key}" value="${escapeHtml(value)}" autocomplete="off" ${attributes}></label>`;
 const controls=account
  ? Object.entries(profileFields).map(([k,label])=>field(k,label,profile[k])).join('')+field('code','Открытый демо-код · 4 цифры',demoCode,'maxlength="4" inputmode="numeric"')
  : topics.map((title,i)=>field('topic'+i,'Пункт '+(i+1),title,'maxlength="36"')).join('')+
   `<label>Приветствие помощника<textarea rows="4" name="greeting" maxlength="400">${escapeHtml(greeting)}</textarea></label>`;
 modal(account?'Профиль и вход':'Главная и чат',account?'Код виден на экране входа. Укажите только тестовые данные.':'Названия меняются, порядок и действия кнопок сохраняются.',`<div class="editor">${controls}</div><button data-act="apply" data-kind="${group}">Сохранить</button>`);
 sheet.scrollTop=0
}
function applySettings(btn){
 const inputs=[...sheet.querySelectorAll('.editor input,.editor textarea')];
 for(const input of inputs){
  const code=input.name==='code';
  if(!input.value.trim()||(code&&!/^\d{4}$/.test(input.value))){
   input.focus();input.scrollIntoView({block:'center'});
   toast(code?'Укажите четыре цифры':'Заполните поле');return
  }
 }
 const values=Object.fromEntries(inputs.map(input=>[input.name,input.value.trim()]));
 if(btn.dataset.kind==='account'){
  for(const key of Object.keys(profileFields))profile[key]=values[key];
  demoCode=values.code
 }else{
  topics=topics.map((_,i)=>values['topic'+i]);greeting=values.greeting
 }
 savedChanges()
}
function savedChanges(){
 const saved=persist();dataScreen();
 toast(saved?'Изменения сохранены':'Изменения действуют до закрытия страницы',1200)
}
function resetSettings(){
 profile={...DEMO.profile};demoCode=String(DEMO.demoCode);
 topics=DEMO.topics.slice();greeting=DEMO.greeting;
 children=DEMO.children.slice();selected=0;
 try{localStorage.removeItem(storageKey);localStorage.removeItem(settingsKey)}catch{}
 dataScreen()
}
function editor(index){
 editing=index;
 const c=children[index]||{};
 const controls=Object.entries(fields).map(([k,label])=>`<label>${label}<input autocomplete="off" maxlength="80" name="${k}" value="${escapeHtml(c[k]||'')}" placeholder="${({date:'ДД.ММ.ГГГГ',issue:'ДД.ММ.ГГГГ',paternityIssue:'ДД.ММ.ГГГГ',name:'Например, Соколова Мира'})[k]||'Необязательно'}"></label>`).join('');
 modal(index<0?'Добавить ребёнка':'Профиль ребёнка','Только вымышленные сведения. Изменения видны в этом браузере.',`<div class="editor">${controls}</div><button data-act="save">Сохранить</button>${index<0?'':'<button data-act="del">Убрать карточку</button>'}`);
 sheet.scrollTop=0
}
function saveChild(){
 const c=Object.fromEntries([...sheet.querySelectorAll('input')].map(e=>[e.name,e.value.trim()]));
 if(!c.name){sheet.querySelector('input').focus();toast('Укажите вымышленные фамилию и имя');return}
 selected=editing<0?children.length:editing;children[selected]=c;
 savedChanges()
 const updated=$('[data-change="'+selected+'"]');
 updated?.scrollIntoView({block:'nearest'})
}
const familyTop=`<h1>Документы и данные</h1><button class="select" data-act="choose">Семья и дети${icon('arrow',2)}</button>`;
function familyList(){return `<div class="dash request">Запросите на себя и детей данные о рождении, перемене имени, отцовстве, сведения о браках и разводах, если они не загрузились автоматически<button class="link" data-act="request">Запросить</button></div>
 <h2>Брак и развод</h2><button class="link manual" data-act="manual">${icon('arrow',2)}Добавить вручную</button>
 <h2>Дети</h2>
 ${children.length?'':'<p class="emptyKids">Нет данных</p>'}
 ${children.map((c,i)=>card(escapeHtml(c.name),label('Дата рождения',show(c.date))+label('Свидетельство о рождении',show(c.birth)),'data-kid="'+i+'"')).join('')}
 <div class="dash"><h3>Статус многодетной семьи</h3><p>${escapeHtml(profile.familyStatus)}</p><button class="link" data-info="Статус многодетной семьи">Проверить</button></div>`}
function detail(){
 const c=children[selected];
 return `<button class="back link" data-act="back">${icon('back',2)}Назад</button><h1>${escapeHtml(c.name)}<br>${escapeHtml(c.patronymic)}</h1>`
}
function docsList(){
 const c=children[selected];
 return records(c).map(([name,value,date],i)=>card(name,'<b>'+show(value)+'</b>'+(date?label('Дата выдачи',show(date)):''),i===1?'':'data-record="'+i+'"')).join('')+`
 <h2>Адреса</h2>
 ${card('Адрес регистрации',show(c.address))}`
}
function web(name,content){
 return render(name,bar('')+'<div class="scroll web '+(name==='child'?'profile':'')+'">'+content+'</div>').querySelector('.web')
}
function family(load=false,restore=false){
 if(load){
  const page=render('family',bar('Идёт загрузка...')+'<div class="load"><img src="assets/loader.png" alt="Загрузка"></div>',true);
  pause(520,()=>page.querySelector('header span').textContent='');
  pause(780,()=>{
   const area=web('family',familyTop+'<div class="placeholder"></div>'+skeleton.repeat(2));
   pause(430,()=>{area.innerHTML=familyTop+familyList()})
  })
 }else{
  const area=web('family',familyTop+familyList());
  if(restore)area.scrollTop=familyY
 }
}
function child(load=false){
 if(!children.length){hideSheet();return toast('Нет карточек детей')}
 if(!children[selected])selected=0;
 const area=web('child',load?'<button class="link back" data-act="back">'+icon('back')+'Назад</button><div class="placeholder"></div>'+skeleton.repeat(3):detail()+docsList());
 if(load){
  pause(200,()=>area.innerHTML=detail()+skeleton.repeat(2));
  pause(580,()=>area.innerHTML=detail()+docsList())
 }
}
function go(name,quick=false){
 if(!unlocked&&name!=='launch')return toast('Для просмотра введите показанный демо-код');
 if(quick){origin='home';familyY=0}
 if(name==='data')return dataScreen();
 if(name==='launch')launch();
 if(name==='home')home();
 if(name==='chat'){
  if(quick){answered=true;draft='';query='Семья и дети'}
  chat(!quick)
 }
 if(name==='family'){
  if(!quick)origin=current==='chat'?'chat':'home';
  familyY=0;family(!quick&&origin==='chat')
 }
 if(name==='child'){
  if(current==='family'&&!quick)familyY=$('.web')?.scrollTop||0;
  child(!quick)
 }
}
function back(){
 if(!overlay.hidden)return hideSheet();
 if(current==='child')return family(false,true);
 if(current==='family'&&origin==='chat')return chat();
 if(current==='family'&&origin==='data')return dataScreen();
 if(!unlocked)return;
 home()
}
const actions={
 dismiss:hideSheet,hide:()=>$('#toast').hidden=true,back,
 closeweb:()=>origin==='chat'?chat():origin==='data'?dataScreen():home(),
 menu:()=>modal(profile.name,'Демонстрационный профиль',shortcuts()+route('data','Данные')+route('launch','Выйти из демо')),
 alerts:()=>modal('Уведомления',profile.notifications),
 services:()=>modal('Услуги','',route('family','Семья и дети')+services.map(([title])=>info(title)).join('')),
 payments:()=>modal('Платежи',profile.balance+'\n'+profile.vehicles),
 about:()=>modal('Помощник','В этом макете чат работает по сценарию из видео. Введите «Семья и дети» или нажмите стрелку отправки.',route('family','Раздел «Семья и дети»')),
 gpt:el=>el.setAttribute('aria-checked',gpt=!gpt),send,
 vote:el=>{const before=el.getAttribute('aria-pressed');el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));el.setAttribute('aria-pressed',before==='false')},
 install:installApp,add:()=>editor(-1),save:saveChild,apply:applySettings,
 preview:()=>{origin='data';family();$('.web h2:nth-of-type(2)').scrollIntoView({block:'start'})},
 del:()=>modal('Убрать карточку?',children[editing].name,'<button data-act="confirmDelete">Убрать с этого устройства</button>'),
 confirmDelete:()=>{children.splice(editing,1);selected=0;savedChanges()},
 reset:()=>modal('Вернуть исходные данные?','Профиль, код, меню, приветствие и карточки детей вернутся к исходным значениям.','<button data-act="confirmReset">Восстановить</button>'),
 confirmReset:resetSettings,
 retryLogin:async el=>{
  const ticket=generation;
  el.disabled=true;el.textContent='Проверяем сеть…';
  const ok=await available();
  if(ticket!==generation)return;
  if(ok)launch();else{offline();toast('Соединение пока недоступно')}
 },eraseDigit:()=>{progress=Math.max(0,progress-1);paint()},clearCode:()=>clearCode(),demoEnter:()=>enterDemo(),
 problem:()=>modal('Проблема с данными','Откройте раздел «Семья и дети», чтобы посмотреть данные ребёнка.',route('family','Семья и дети')),
 missing:()=>{answered=false;chat()},
 retry:()=>toast('Сведения о недвижимости не найдены'),
 choose:()=>modal('Документы и данные','','<button data-act="dismiss">Семья и дети ✓</button>'+route('child','Карточка ребёнка')),
 manual:()=>modal('Добавить вручную','',info('Свидетельство о браке')+info('Свидетельство о разводе')),
 request:()=>toast('Демо · Запрос не отправлен')
};
document.addEventListener('pointerdown',e=>{if(e.target.closest('.compose button'))e.preventDefault()});
document.addEventListener('click',e=>{
 if(e.target===overlay)return hideSheet();
 const btn=e.target.closest('button,[data-go]');if(!btn)return;
 const d=btn.dataset;
 if(d.go)return go(d.go,!!btn.closest('aside'));
 if(d.info)return modal(d.info,'Этот экран не показан в записи. В макете доступен раздел «Семья и дети».',route('family','Семья и дети'));
 if(d.record){const [name,value,date]=records(children[selected])[d.record];return modal(name,(value||'Нет данных')+(date?'\nДата выдачи  '+date:'')+'\n\nДемонстрационные данные')}
 if(d.group)return editSettings(d.group);
 if(d.change!==undefined)return editor(Number(d.change));
 if(d.kid!==undefined){selected=Number(d.kid);return go('child')}
 if(d.digit!==undefined)return step(d.digit);
 if(d.story){const [title,img]=stories[d.story];return modal(title,'',d.story==='3'?'':'<img alt="" style="width:60%;border-radius:1rem;margin:1.5rem auto" src="'+img+'">')}
 if(d.act)actions[d.act]?.(btn)
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')back()});
window.addEventListener('resize',()=>{if(current==='chat')lastMessage()});

view.addEventListener('wheel',e=>{
 const strip=e.target.closest('.horizontal');if(strip&&Math.abs(e.deltaY)>Math.abs(e.deltaX)&&strip.scrollWidth>strip.clientWidth){
  const old=strip.scrollLeft;strip.scrollLeft+=e.deltaY;if(old!==strip.scrollLeft)e.preventDefault()
 }
},{passive:false});
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>toast('Офлайн-режим недоступен'))
}
launch()
