"use strict";
const L=window.LESSONS;
const modes=[
 ["learn","▤","Обучение","Пошаговые уроки","От пустого проекта до рабочего результата в Visual Studio и СУБД."],
 ["practice","⌘","Практика","Интерактивная лаборатория","SQL в браузере, симуляция WPF, реальные проверки хеша и HTTP-сценарии."],
 ["route","◎","На тройку","Маршрут на 51 балл","Выберите достаточный набор критериев, отслеживайте остаток и резерв."],
 ["exam","◷","Пробный экзамен","Самостоятельная работа · 240 мин","Выполните задания без подсказок, зафиксируйте результаты и оцените их после сдачи."]
];
let normalState=st, examState=null;
try{examState=JSON.parse(localStorage.getItem("de-praktikum-2027-exam-v2")||"null")}catch{}
const defaultPlan=()=>Object.fromEntries(T.rubric.map(r=>[r.id,r.target]));
const exactPlan=()=>({...defaultPlan(),vh:2.5});
function normalizeState(x){
 const state={...initial(),...x,lessonChecks:x?.lessonChecks||{},gapDone:x?.gapDone||{},gapAttempts:x?.gapAttempts||{},gapAnswers:x?.gapAnswers||{},apiTests:x?.apiTests||{},plan:{...defaultPlan(),...x?.plan},manual:{...x?.manual},examArtifacts:x?.examArtifacts||{}};
 // Migrate only once. Preserve all training scores, drafts and exam data.
 if(!x?.rubricScaleV2){
  const legacyPlan=x?.plan||{},legacyManual=x?.manual||{};
  const priorDefault=T.rubric.every(r=>clamp(legacyPlan[r.id],r.max)===(r.id==="is"?7:r.target));
  state.legacyManual={...legacyManual};state.legacyPlan={...legacyPlan};
  if(priorDefault)state.plan=defaultPlan();
  for(const r of T.rubric){
   const oldPlan=state.plan[r.id],oldManual=state.manual[r.id];
   state.plan[r.id]=scalePoints(r,oldPlan);
   if(Object.hasOwn(legacyManual,r.id))state.manual[r.id]=scalePoints(r,oldManual);
   if(Number(oldPlan)!==state.plan[r.id]||Object.hasOwn(legacyManual,r.id)&&Number(oldManual)!==state.manual[r.id])state.scaleMigrationNotice=true;
  }
  if(priorDefault)state.scaleMigrationNotice=true;
 }
 state.rubricScaleV2=true;
 return state;
}
normalState=normalizeState(normalState);
if(normalState.mode==="exam"||!modes.some(m=>m[0]===normalState.mode))normalState.mode="learn";
st=normalState;
if(examState)examState=normalizeState(examState);
if(examState&&localStorage.getItem("de-praktikum-active-v2")==="exam"){st=examState;st.mode="exam"}
save=()=>{try{localStorage.setItem("de-praktikum-2027-v1",JSON.stringify(normalState));if(examState)localStorage.setItem("de-praktikum-2027-exam-v2",JSON.stringify(examState));localStorage.setItem("de-praktikum-active-v2",st.mode==="exam"?"exam":"normal")}catch{}};
const examRunning=()=>st.mode==="exam"&&st.clock.started!==null&&left()>0&&!st.examFinished;
const examComplete=()=>st.mode==="exam"&&!!st.examFinished;
function enterMode(mode,route="home"){
 if(!modes.some(m=>m[0]===mode))return;
 if(st.mode==="exam"&&mode!=="exam"&&examRunning()){modal("Завершить пробный экзамен?","При переходе в режим обучения текущая попытка будет завершена. Работы и время сохранятся.",()=>{finishExam(false);enterMode(mode,route)},"Завершить и выйти");return}
 if(mode==="exam"){
   if(!examState)examState=normalizeState({...initial(),mode:"exam",route:"home",examFinished:null});
   st=examState;st.mode="exam";
 }else{st=normalState;st.mode=mode}
 st.route=route;save();render();window.scrollTo(0,0);$("#sidebar").classList.remove("open")
}
function resetActiveProgress(){if(st.mode==="exam"){examState=normalizeState({...initial(),mode:"exam"});st=examState}else{const mode=st.mode;normalState=normalizeState({...initial(),mode});st=normalState}hashInspection=null;labNotice("");save();go("home")}
const oldNav=nav;
nav=function(){
 $("#modeNav").innerHTML=modes.map(([id,ic,name])=>'<button class="nav-item mode-item '+(st.mode===id?"active":"")+'" data-mode="'+id+'" '+(st.mode===id?'aria-current="true"':'')+'><span class="nav-icon">'+ic+'</span>'+e(name)+'</button>').join("");
 if(st.mode==="exam"){
   const links=[["home","⌂","Пробный экзамен"],...(examRunning()||examComplete()?T.modules.map((m,i)=>[m.id,String(i+1),m.nav]):[]),...(examComplete()?[["score","▥","Оценить работу"]]:[])];
   $("#nav").innerHTML=links.map(([id,ic,name])=>'<button class="nav-item '+(st.route===id?"active":"")+'" data-go="'+id+'"><span class="nav-icon">'+ic+'</span>'+e(name)+(T.modules.some(m=>m.id===id)?'<span class="nav-score">'+(st.examArtifacts[id]?"✓":"")+'</span>':"")+'</button>').join("");
 }else{
 oldNav();if(st.mode==="learn")T.modules.forEach(m=>{const el=$('#nav [data-go="'+m.id+'"] .nav-score');if(el)el.textContent=lessonCount(m.id)+"/"+L[m.id].steps.length});
 }
 for(const el of $$(".side-bottom .portal-link,.side-bottom [data-go='sources'],#resetProgress"))el.hidden=st.mode==="exam"&&examRunning();
}
function lessonCount(id){return L[id].steps.filter((_,i)=>st.lessonChecks[id+"-"+i]).length}
const normalScores=scores;
scores=function(id){if(id==="api")return Object.values(st.apiTests||{}).filter(Boolean).length*5;return normalScores(id)}
const plannedPoints=r=>scalePoints(r,st.plan[r.id]);
const practicePositionPoints=r=>scalePoints(r,r.id.startsWith("v")?st.marks[r.id]||0:scores(r.id));
function planned(id){return id==="var"?sum(T.rubric.slice(6).map(plannedPoints)):plannedPoints(T.rubric.find(r=>r.id===id))}
const planSum=()=>sum(T.rubric.map(plannedPoints));
const routeEarned=id=>id==="var"?sum(T.rubric.slice(6).map(r=>Math.min(plannedPoints(r),practicePositionPoints(r)))):Math.min(practicePositionPoints(T.rubric.find(r=>r.id===id)),planned(id));
const oldGo=go;
go=function(id){
 if(st.mode==="exam"&&id!=="home"&&(!examRunning()&&!examComplete()||!T.modules.some(m=>m.id===id)&&!(id==="score"&&examComplete())))return;
 oldGo(id)
}
const oldUpdateClock=updateClock;
updateClock=function(){
 if(st.mode!=="exam"){ $("#globalClock").hidden=true;$("#timerAction").hidden=true;return}
 $("#globalClock").hidden=false;$("#timerAction").hidden=false;
 if(st.clock.started!==null&&left()<=0&&!st.examFinished){finishExam(true);return}
 $("#globalClock").textContent=fmtTime(left());
 $("#timerAction").textContent=examRunning()?"Завершить":examComplete()?"Завершён":"Начать пробник";
 $("#timerAction").disabled=examComplete();
};
$("#timerAction").onclick=()=>{if(examRunning())requestFinish();else if(!examComplete())beginExam()};
function modeCards(){return '<div class="mode-grid">'+modes.map(([id,ic,name,title,desc])=>'<button class="mode-card '+(st.mode===id?"selected":"")+'" data-mode="'+id+'"><div class="mode-card-top"><span class="mode-symbol">'+ic+'</span>'+(st.mode===id?pill("Текущий","teal"):"")+'</div><h3>'+e(name)+'</h3><span class="mode-title">'+e(title)+'</span><p>'+e(desc)+'</p><span class="mode-cta">'+(st.mode===id?"Открыто":"Перейти")+' →</span></button>').join("")+'</div>'}
function learningHome(){
 const done=sum(T.modules.map(m=>lessonCount(m.id))),all=sum(T.modules.map(m=>L[m.id].steps.length));
 const next=T.modules.find(m=>lessonCount(m.id)<L[m.id].steps.length);
 return head("ДЭ.Практикум","Специалист по информационным системам · КИМ 09.02.07-5-2027")+
 '<section class="academy-hero"><div><div class="eyebrow">Учебная платформа</div><h2>Подготовка, которая приводит к работающему проекту.</h2><p>Разберите задания, соберите решения на C# и WPF, проверьте себя в интерактивных лабораториях.</p><div class="actions"><button class="primary" data-go="'+(next?.id||"check")+'">'+(next?"Продолжить обучение":"Чек-лист сдачи")+'</button><button class="outline" data-mode="route">Маршрут на 51 балл</button></div></div><div class="academy-progress"><span>Ваше обучение</span><strong>'+done+'<small> / '+all+'</small></strong>'+bar(done,all)+'<span>контрольных точек выполнено</span></div></section>'+
 modeCards()+'<div class="section-title"><h2>Учебная программа</h2><span>6 заданий + вариативная часть</span></div>'+
 '<div class="course-list">'+T.modules.map((m,i)=>'<button class="course-row" data-go="'+m.id+'"><span class="course-number">'+String(i+1).padStart(2,"0")+'</span><span class="course-info"><strong>'+e(m.name)+'</strong><small>'+e(L[m.id].tool)+'</small></span><span class="course-progress">'+bar(lessonCount(m.id),L[m.id].steps.length)+'<small>'+lessonCount(m.id)+' / '+L[m.id].steps.length+' точек</small></span><span class="course-end">'+m.time+' мин · '+m.max+' б. <b>→</b></span></button>').join("")+'</div>'+
 '<div class="note info">Выполнение урока и результат тренажёра не являются официальной экспертной оценкой. Макеты, C# и XAML проверяйте в Visual Studio. Вариативные критерии — по сетке преподавателя.</div>'
}
function practiceHome(){
 return head("Интерактивная практика","Отрабатывайте отдельные навыки: запросы, авторизацию, интерфейсы, API и документацию.")+
 '<section class="hero"><div><h2>'+total()+' / 100 учебных баллов</h2><p>Баллы рассчитываются по упражнениям, а для реальных проектов предусмотрена отдельная оценка.</p><div class="actions"><button class="primary" data-go="'+(T.modules.find(m=>scores(m.id)<m.max)?.id||"score")+'">Продолжить практику</button><button class="outline" data-go="score">Калькулятор</button></div></div><div class="hero-right"><div class="ring" style="--p:'+total()+'%"><div class="ring-value">'+total()+'<small>из 100</small></div></div></div></section>'+
 modeCards()+'<div class="section-title"><h2>Лаборатории</h2></div><div class="route-grid">'+T.modules.map(m=>'<article class="card route-card" tabindex="0" role="button" data-go="'+m.id+'"><h3>'+e(m.name)+'</h3><p>'+e(m.desc)+'</p>'+bar(scores(m.id),m.max)+'<div class="route-foot"><span>'+m.time+' мин</span><b>'+scores(m.id)+' / '+m.max+' б.</b></div></article>').join("")+'</div>'
}
function gapMarkup(id,g){const [gid,question,answer,hint,why]=g,tries=st.gapAttempts[gid]||0,done=st.gapDone[gid];return '<div class="gap-task"><label for="gap-'+gid+'"><b>'+e(question)+'</b></label><div class="gap-input"><input id="gap-'+gid+'" data-gap="'+gid+'" value="'+e(st.gapAnswers[gid]||"")+'" autocomplete="off" spellcheck="false" placeholder="Введите ответ"><button class="secondary" data-gap-check="'+gid+'">Проверить</button></div>'+(done?'<div class="feedback correct">Верно. '+e(why)+'</div>':tries?'<div class="feedback wrong">'+(tries===1?'Подсказка: '+e(hint):'Разбор: '+e(why)+' Попробуйте ещё раз.')+'</div>':"")+'</div>'}
function lessonPage(m){const l=L[m.id],i=T.modules.indexOf(m);return head(m.name,l.goal,"Режим обучения",'<button class="outline" data-mode="practice" data-mode-route="'+m.id+'">Практика →</button>')+
 '<div class="page-grid"><div><section class="panel lesson-intro"><div class="section-title"><h2>Рабочее окружение</h2>'+pill(m.time+" мин · "+m.max+" б.","blue")+'</div><p>'+e(l.tool)+'</p>'+(l.download?'<a class="btn primary" href="'+e(l.download[0])+'" download>'+e(l.download[1])+'</a>':'')+(l.extra?'<a class="btn outline" href="'+e(l.extra[0])+'" download>'+e(l.extra[1])+'</a>':'')+(m.id==="is"?'<a class="btn outline" href="lab/users.sql" download>Схема Users.sql</a>':m.id==="api"?'<a class="btn outline" href="lab/notes.sql" download>Схема заметок SQL</a>':"")+'</section>'+
 l.steps.map(([title,desc,check],n)=>'<section class="panel lesson-step"><div class="lesson-step-head"><span class="step-number">'+(n+1)+'</span><h2>'+e(title)+'</h2></div><p>'+e(desc)+'</p><label class="checkpoint"><input type="checkbox" data-lesson-check="'+m.id+'-'+n+'" '+(st.lessonChecks[m.id+"-"+n]?"checked":"")+'><span><b>Контрольная точка</b><br>'+e(check)+'</span></label></section>').join("")+
 '<section class="panel"><div class="section-title"><h2>Мини-тренировка</h2>'+pill(l.gaps.filter(g=>st.gapDone[g[0]]).length+" / "+l.gaps.length,"teal")+'</div><p>Впишите недостающий элемент. Подсказка появится после ошибки.</p>'+l.gaps.map(g=>gapMarkup(m.id,g)).join("")+'</section>'+
 '<div class="note warning"><b>Типичная ошибка</b><p>'+e(l.mistake)+'</p></div><div class="actions"><button class="primary" data-mode="practice" data-mode-route="'+m.id+'">Выполнить лабораторию</button><button class="outline" data-go="'+(T.modules[i+1]?.id||"check")+'">'+(i===6?"Чек-лист":"Следующий урок")+'</button></div></div>'+
 '<aside class="sticky-side"><section class="panel"><div class="eyebrow">Прогресс урока</div><div class="big-score">'+lessonCount(m.id)+' <small>/ '+l.steps.length+'</small></div>'+bar(lessonCount(m.id),l.steps.length)+'<div class="stat-line"><span>Результат практики</span><strong>'+scores(m.id)+' / '+m.max+'</strong></div><div class="note info"><b>Что сдавать</b><p>'+e(m.deliver)+'</p></div><div class="actions"><button class="outline" data-go="sources">Материалы КИМ</button></div></section></aside></div>'
}
function routeHome(){
 const p=planSum(),n=sum(T.rubric.map(practicePositionPoints)),earned=sum(T.rubric.map(r=>Math.min(plannedPoints(r),practicePositionPoints(r))));
 return head("Маршрут на тройку","Минимум для нашей подготовки — 51 балл. Выбирайте позиции 0, 1 или 2 для каждого пункта.")+
 '<section class="hero"><div><div class="eyebrow">Ваш учебный план</div><h2>'+fmtScore(p)+' / 100 баллов</h2><p>'+(p>=51?'План достигает цели. Запас: '+fmtScore(p-51)+' б.':'До цели не хватает '+fmtScore(51-p)+' б.')+' Фактический результат зависит от экспертной оценки.</p><div class="actions"><button class="primary" data-reset-plan>План с запасом 53,5</button><button class="outline" data-exact-plan>Ровно 51</button><button class="outline" data-route-next>Продолжить подготовку</button></div></div><div class="hero-right"><div class="ring" style="--p:'+clamp(earned/Math.max(1,p)*100,100)+'%"><div class="ring-value">'+fmtScore(earned)+'<small>из '+fmtScore(p)+' по плану</small></div></div><div class="hero-stats"><div><strong>'+fmtScore(Math.max(0,51-n))+'</strong>до цели в оценке</div><div><strong>'+fmtScore(n)+'</strong>условно по практике</div></div></div></section>'+
 '<div class="page-grid"><div>'+scaleNotice()+'<section class="panel"><div class="section-title"><h2>Инвариантные задания</h2>'+pill("75 баллов","blue")+'</div>'+
 T.rubric.slice(0,6).map(r=>rubricSelector(r,"plan",plannedPoints(r))).join("")+'</section><section class="panel"><div class="section-title"><h2>Вариативная часть</h2>'+pill("25 баллов","teal")+'</div>'+
 T.rubric.slice(6).map(r=>rubricSelector(r,"plan",plannedPoints(r))).join("")+'</section>'+
 '<div class="actions"><button class="outline" data-export-plan>Скачать план</button><button class="outline" data-go="score">Оценить фактическую работу</button></div></div><aside class="sticky-side"><section class="panel"><h2>Очередность</h2>'+
 T.modules.filter(m=>planned(m.id)>0).map(m=>'<button class="plan-task" data-go="'+m.id+'"><b>'+e(m.nav)+'</b><span>'+fmtScore(routeEarned(m.id))+' / '+fmtScore(planned(m.id))+' б. →</span>'+bar(routeEarned(m.id),planned(m.id))+'</button>').join("")+'<div class="note info">Выполнение тренировочных упражнений преобразовано в позиции 0–2 без завышения. Это условная оценка. Полный пример маршрута: 53,5 балла; уменьшение позиции хеширования с 2 до 1 даёт ровно 51.</div></section></aside></div>'
}
function captchaPuzzle(){const value=Number(st.draft.captcha)||0;return '<div class="captcha-block"><label for="captcha">CAPTCHA: переместите фрагмент на пустое место</label><div class="puzzle-scene"><div class="puzzle-grid"><div class="puzzle-tile p1"></div><div class="puzzle-tile p2"></div><div class="puzzle-tile p3"></div><div class="puzzle-hole"></div></div><div id="puzzle-piece" class="puzzle-piece" style="--position:'+clamp(value,100)+'%" aria-hidden="true"></div></div><input id="captcha" data-draft="captcha" type="range" min="0" max="100" step="1" value="'+clamp(value,100)+'" aria-label="Положение фрагмента CAPTCHA"><small>Передвиньте фрагмент так, чтобы восстановить рисунок.</small></div>'}
function paintPuzzle(){const v=$("#captcha")?.value||0;const p=$("#puzzle-piece");if(p)p.style.left="calc("+(Number(v)*40/64)+"% + "+(Number(v)*57/64)+"px)"}
const NOTES=[{id:1,title_user:"План работы - student",content:"Составить схему.",formatted_date:"05.03.2027",user:1},{id:2,title_user:"Список задач - teacher",content:"Проверить API.",formatted_date:"15.04.2027",user:2},{id:3,title_user:"Проверка - student",content:"Проверить JSON.",formatted_date:"03.02.2027",user:1},{id:4,title_user:"Документация - teacher",content:"Заполнить шаблон.",formatted_date:"07.05.2027",user:2},{id:5,title_user:"Тесты - student",content:"Текст с \"кавычками\".\nНовая строка.",formatted_date:"21.05.2027",user:1}];
const API_SCENARIOS=[["all","Все заметки","/api/notes",200,"array",5],["filter","Фильтр автора","/api/notes?userId=1",200,"array",3],["empty","Автор без заметок","/api/notes?userId=3",200,"array",0],["invalid","Неверный параметр","/api/notes?userId=abc",400,"error",null],["failure","Сбой БД","/api/notes",500,"error",null]];
function simulateNotes(method,path,offline){
 let url;try{url=new URL(path,"http://localhost");if(url.origin!=="http://localhost"||!["/notes","/api/notes"].includes(url.pathname))throw 0}catch{return {status:404,name:"Not Found",body:{error:"Маршрут не найден"},key:null}}
 if(method!=="GET")return {status:405,name:"Method Not Allowed",body:{error:"Метод не поддерживается"},key:null};
 let vals=url.searchParams.getAll("userId"),id=null;
 if(vals.length){if(vals.length!==1||!/^\d+$/.test(vals[0])||+vals[0]<1||+vals[0]>2147483647)return {status:400,name:"Bad Request",body:{error:"Некорректный userId"},key:"invalid"};id=+vals[0]}
 if(offline)return {status:500,name:"Internal Server Error",body:{error:"База данных недоступна"},key:"failure"};
 return {status:200,name:"OK",body:NOTES.filter(n=>!id||n.user===id).map(({user,...n})=>n),key:id===null?"all":id===1?"filter":id===3?"empty":null}
}
apiLab=function(){
 const r=st.results.notesResponse,sc=API_SCENARIOS.find(x=>x[0]===(st.draft.apiScenario||"all"))||API_SCENARIOS[0];
 return '<section class="panel"><div class="section-title"><h2>API заметок · HTTP-лаборатория</h2>'+pill("Симуляция","blue")+'</div><p>Пять контрольных сценариев по контракту заметок. Фильтр userId — учебное расширение для воспроизведения ошибок и пустого списка. Для реального API используйте Visual Studio.</p><div class="scenario-grid">'+API_SCENARIOS.map(s=>'<button class="scenario '+(sc[0]===s[0]?"selected":"")+'" data-api-scenario="'+s[0]+'"><b>'+e(s[1])+'</b><small>'+e(s[2])+'</small>'+pill(st.apiTests[s[0]]?"✓ 5 б.":"0 / 5",st.apiTests[s[0]]?"teal":"")+'</button>').join("")+'</div>'+
 '<div class="request-row">'+selectField("notesMethod","Метод",[["GET","GET"],["POST","POST"]],"GET")+field("notesPath","Маршрут",sc[2])+'</div><label class="checkpoint"><input type="checkbox" id="notesOffline" '+(st.draft.notesOffline==="1"?"checked":"")+'><span>Имитировать недоступную БД</span></label><div class="actions"><button class="primary" data-notes-send>Отправить запрос</button></div>'+
 (r?'<div class="response-head"><b>HTTP '+r.status+' '+e(r.name)+'</b>'+pill("application/json","blue")+'</div><pre class="code-read">'+e(JSON.stringify(r.body,null,2))+'</pre>':"")+
 '<h3>Напишите проверку</h3><div class="form-grid">'+field("notesStatus","Ожидаемый HTTP-статус","","number")+selectField("notesType","Ожидаемый тип JSON",[["","Выбрать"],["array","Массив"],["error","Объект ошибки"]],"")+field("notesCount","Число записей (для массива)","","number")+'</div><div class="actions"><button class="secondary" data-notes-test>Запустить тест</button><a class="btn outline" href="lab/NotesApi.postman_collection.json" download>Коллекция Postman</a></div>'+
 (st.results.notesTest?'<div class="feedback '+(st.results.notesTest.pass?"correct":"wrong")+'">'+e(st.results.notesTest.text)+'</div>':"")+'<div class="note info">Для 200 проверяется JSON-массив, его длина и формат четырёх полей. Для 400/500 — объект error. Учебная коллекция содержит реальные тесты для локального сервера.</div></section>'
}
docsLab=function(){const r=st.results.notesDocs;return '<section class="panel"><h2>Документирование GET /notes</h2><p>Заполните карточку учебного API с фильтром userId. Для примеров используйте ответ из лаборатории. На экзамене используйте настоящий шаблон из Приложения 3.</p><div class="form-grid">'+field("notesDocBase","Базовый URL","")+selectField("notesDocMethod","Метод",[["","Выбрать"],["GET","GET"],["POST","POST"]],"")+field("notesDocPath","Путь","")+field("notesDocParam","Параметр","")+field("notesDocStatus","Коды ответа (через пробел)","")+'<label class="field full"><span>Пример ответа для автора без заметок</span><textarea id="notesDocBody" data-draft="notesDocBody" placeholder="JSON">'+e(st.draft.notesDocBody||"")+'</textarea></label><label class="field full"><span>Пример JSON ошибки сервера</span><textarea id="notesDocError" data-draft="notesDocError" placeholder="JSON">'+e(st.draft.notesDocError||"")+'</textarea></label></div><div class="actions"><button class="primary" data-notes-doc-check>Проверить</button><button class="outline" data-notes-doc-export>Скачать описание</button><a class="btn outline" href="lab/Документация_API_учебный_шаблон.docx" download>Шаблон Word</a></div>'+(r?'<div class="feedback '+(r.score===6?"correct":"wrong")+'">'+r.score+' / 6 б. '+e(r.message)+'</div>':"")+'</section>'}
S.api='// См. полный пример в lab/NotesApi.zip.\n// JOIN notes + users, затем преобразуйте результат в DTO.\nreturn Results.Ok(rows.Select(n => new {\n    id = n.Id,\n    title_user = n.Title + " - " + n.Login,\n    content = n.Content,\n    formatted_date = n.CreatedAt.ToString("dd.MM.yyyy", CultureInfo.InvariantCulture)\n}));';
T.modules.find(m=>m.id==="api").questions=[
{id:"api1",points:0,title:"Какой HTTP-метод читает заметки?",opts:["POST","GET","DELETE"],correct:1,why:"GET не меняет состояние."},
{id:"api2",points:0,title:"Что вернуть, если заметок нет?",opts:["404","200 и []","500"],correct:1,why:"Корректный пустой массив — успех."},
{id:"api3",points:0,title:"Как сформировать JSON?",opts:["Results.Ok(объект)","Склеить строку","Показать MessageBox"],correct:0,why:"ASP.NET сериализует DTO."},
{id:"api4",points:0,title:"Формат даты 05.03.2027?",opts:["dd.mm.yyyy","dd.MM.yyyy","yyyy-MM-dd"],correct:1,why:"MM — месяцы, mm — минуты."},
{id:"api5",points:0,title:"Как проверить ошибку 500?",opts:["Запросить отсутствующего автора","Проверить недоступность БД и JSON","Удалить базу"],correct:1,why:"Имитируйте сбой соединения безопасно."}];
const baseQuiz=quiz;
quiz=function(m){return m.id==="api"?baseQuiz(m).replace("Баллы начисляются за правильные ответы.","Диагностические вопросы не начисляют баллы; 25 баллов доступны в HTTP-лаборатории.").replaceAll('<span class="pill blue">0 б.</span>',""):baseQuiz(m)}
T.modules.find(m=>m.id==="is").questions.find(q=>q.id==="is3").title="Как обработать неверный пароль или CAPTCHA?";
T.modules.find(m=>m.id==="is").questions.find(q=>q.id==="is3").why="Учитывайте ошибочный пароль и пазл как одну неудачную попытку; после успеха счётчик сбрасывается.";
T.modules.find(m=>m.id==="api").desc="API заметок: JOIN, DTO, форматирование даты, HTTP 200/400/500 и коллекция тестов.";
const baseModule=modulePage;
modulePage=function(m){let h=baseModule(m);if(st.mode==="route")h='<div class="note info">Цель настройки: '+planned(m.id)+' из '+m.max+' баллов. <button class="small outline" data-mode="route">Вернуться к плану</button></div>'+h;return h}
const examTasks={
 er:"По модели учебного производства разработайте ER-диаграмму в 3НФ. Отразите заказчиков, заказы, позиции, изделия, материалы, спецификации и технологические операции. Укажите ключи, атрибуты и кратности. Сдайте PDF.",
 db:"Создайте на основании ER-диаграммы БД на выделенном сервере. Задайте ключи, связи, обязательные поля, ограничения. Импортируйте заказчиков из JSON и данные учебного варианта. Сохраните SQL-скрипт.",
 sql:"Вычислите количество продукции в заказах и полную стоимость каждого заказа с учётом количества, норм расхода материалов, цен и стоимости технологических операций. Сдайте два выполненных запроса и результаты.",
 is:"Реализуйте на C#/WPF авторизацию с проверкой логина, пароля и пазла, блокировку после трёх ошибок, разграничение ролей. Администратор добавляет, редактирует и разблокирует пользователей. Проверьте сохранение изменений в БД.",
 api:"Создайте API на C# для получения заметок из БД: id, title_user, content, formatted_date. При успешном отсутствии данных верните пустой массив с 200, при некорректном запросе — 400, при сбое — 500. Сохраните коллекцию запросов с тестами 200, 500 и JSON.",
 docs:"Создайте документацию реализованного API по шаблону преподавателя: базовый URL, доступные методы, параметры, описание, формат ответов, коды и примеры запросов и ответов.",
 var:"Спроектируйте макеты администратора и пользователя, разработайте окно пользователя, реализуйте хеширование с индивидуальной солью и смену пароля. Сдайте проекты интерфейсов и исходники."
};
function beginExam(){
 modal("Начать самостоятельный пробник?","Будет создана новая попытка с таймером 240 минут без паузы и без подсказок. Предыдущая попытка (если есть) заменится; обучение и практика останутся.",()=>{
 examState=normalizeState({...initial(),mode:"exam",route:"er",clock:{left:14400,started:Date.now()},examStarted:Date.now(),examFinished:null});st=examState;save();render();window.scrollTo(0,0)
 },"Начать")
}
function finishExam(expired){
 if(st.mode!=="exam"||st.examFinished)return;
 st.examElapsed=Math.min(14400,Math.max(0,14400-left()));st.examFinished=Date.now();st.clock={left:0,started:null};st.route="home";save();render();window.scrollTo(0,0);toast(expired?"Время истекло. Попытка завершена.":"Работы зафиксированы. Перейдите к оценке.")
}
function requestFinish(){modal("Завершить пробный экзамен?","После завершения нельзя редактировать материалы попытки. Можно будет оценить работу по сетке преподавателя и скачать отчёт.",()=>finishExam(false),"Завершить")}
function examHome(){
 const done=Object.values(st.examArtifacts||{}).filter(Boolean).length;
 return head("Пробный демонстрационный экзамен","Самостоятельная работа в Visual Studio и СУБД. Учебная попытка без выдачи ответов.")+
 '<section class="hero"><div><div class="eyebrow">'+(examComplete()?"Попытка завершена":examRunning()?"Попытка в процессе":"Подготовка к пробнику")+'</div><h2>'+ (examComplete()?"Оцените свою работу":examRunning()?"Таймер идёт":"240 минут · 100 баллов")+'</h2><p>'+(examComplete()?"Материалы зафиксированы. Фактические баллы выставляет преподаватель или студент при самопроверке.":examRunning()?"Продолжите выполнение и фиксируйте названия сохранённых файлов.": "При старте появятся семь блоков без подсказок. Создавайте результаты в локальных приложениях; сайт фиксирует черновики и названия файлов, не проверяет сборку WPF.")+'</p><div class="actions">'+(examComplete()?'<button class="primary" data-go="score">Оценить результаты</button><button class="outline" data-exam-start>Новая попытка</button>':examRunning()?'<button class="primary" data-go="'+(T.modules.find(m=>!st.examArtifacts[m.id])?.id||"er")+'">Продолжить</button><button class="outline" data-exam-finish>Завершить</button>':'<button class="primary" data-exam-start>Начать пробник</button>')+'</div></div><div class="hero-right"><div class="ring" style="--p:'+(done/7*100)+'%"><div class="ring-value">'+done+'<small>из 7 сдано</small></div></div></div></section>'+
 '<div class="note info">Учебные задания основаны на структуре Тома 1 и предоставленной преподавателем сетке ВЧ. Режим не является официальной экзаменационной системой и не препятствует внешним источникам.</div>'+
 '<section class="panel"><h2>План работы</h2>'+table(["Задание","Время","Макс.","Работа"],T.modules.map(m=>[m.name,m.time+" мин",m.max+" б.",st.examArtifacts[m.id]?"Зафиксирована":"Не зафиксирована"]))+'</section>'+
 (examComplete()?'<section class="panel"><h2>Итог</h2><p>Затрачено: '+fmtTime(st.examElapsed||0)+'. Оценка по вашей сетке: '+fmtScore(manualTotal())+' из 100.</p><div class="actions"><button class="primary" data-exam-report>Скачать отчёт попытки</button><button class="outline" data-mode="learn">Вернуться к обучению</button></div></section>':"")
}
function examModule(m){
 const i=T.modules.indexOf(m),locked=examComplete(),key="exam-"+m.id,art=st.examArtifacts[m.id]||"";
 return head(m.name,examTasks[m.id],"Пробный экзамен · задание "+(i+1),pill(m.max+" б. · "+m.time+" мин","blue"))+
 '<div class="page-grid"><section class="panel"><h2>Материалы работы</h2><p>Создавайте файлы на компьютере. Сохраните здесь черновик, описание или фрагмент кода и название фактического результата. Сайт не загружает файлы и не заменяет сдачу преподавателю.</p><label class="field full"><span>Черновик / SQL / C# / примечания</span><textarea class="editor" data-draft="'+key+'" '+(locked?"readonly":"")+'>'+e(st.draft[key]||"")+'</textarea></label><div class="actions"><button class="outline" data-exam-draft="'+m.id+'">Скачать черновик</button>'+(m.id==="db"?'<button class="outline" data-exam-customer>Скачать учебный JSON</button>':"")+'</div><label class="field full"><span>Названия сохранённых файлов</span><input id="artifactName" value="'+e(art)+'" placeholder="Например: work.sql" '+(locked?"readonly":"")+'></label>'+(locked?'': '<button class="primary" data-exam-artifact="'+m.id+'">Зафиксировать результат</button>')+(art?'<div class="feedback correct">Зафиксировано: '+e(art)+'</div>':"")+'<div class="actions"><button class="outline" data-go="home">К плану пробника</button><button class="primary" data-go="'+(T.modules[i+1]?.id||"home")+'">'+(i===6?"К завершению":"Следующее задание")+'</button></div></section><aside class="sticky-side"><section class="panel"><h2>Что подготовить</h2><p>'+e(m.deliver)+'</p><div class="stat-line"><span>Плановое время</span><strong>'+m.time+' мин</strong></div><div class="stat-line"><span>Максимум</span><strong>'+m.max+' б.</strong></div><div class="note info">Проверка фактических файлов — после завершения.</div></section></aside></div>'
}
function examScore(){return head("Оценка пробного экзамена","Выберите позицию 0–2 по фактически продемонстрированным результатам. Оценивание доступно только после завершения попытки.")+
 '<div class="page-grid"><div>'+scaleNotice()+'<section class="panel"><div class="section-title"><h2>Инвариантные задания</h2>'+pill("75 баллов","blue")+'</div>'+T.rubric.slice(0,6).map(rangeRow).join("")+'</section><section class="panel"><div class="section-title"><h2>Вариативная часть</h2>'+pill("25 баллов","teal")+'</div>'+T.rubric.slice(6).map(rangeRow).join("")+'<div class="actions"><button class="primary" data-exam-report>Скачать отчёт</button></div></section></div><aside class="sticky-side">'+manualSummary(manualTotal())+'</aside></div>'
}
const baseCheck=checkPage;
checkPage=function(){return baseCheck().replace('data-action="finishTimer">Завершить пробник','data-mode="exam">Открыть пробник')};
const baseSources=sourcesPage;
sourcesPage=function(){return baseSources()+'<section class="panel"><h2>Учебные материалы</h2><p>Наши примеры SQL Server, WPF и ASP.NET Core доступны из уроков. Выбирайте СУБД, версию .NET и редакторы, реально разрешённые площадкой. Для самостоятельных занятий используется синтетический набор данных; не подменяйте им выданные задания.</p><a href="https://nikiffffka.github.io/education/demoexam/" target="_blank" rel="noopener noreferrer">Дополнительное руководство коллеги (C# и MySQL)</a><p>В задании 3 официальный образец просит получить полную стоимость заказа; разделение расчёта на два запроса — учебная методика преподавателя. Требования ВЧ и распределение 25 баллов — по предоставленной локальной сетке, которую необходимо сверить с утверждённым Томом 2.</p></section>'};
render=function(){
 nav();const m=T.modules.find(x=>x.id===st.route);
 $("#crumb").textContent=m?m.name:({home:modes.find(x=>x[0]===st.mode)?.[2]||"Обзор",score:"Калькулятор баллов",check:"Чек-лист сдачи",sources:"Источники"}[st.route]||"Обзор");
 if(st.mode==="exam")$("#main").innerHTML=st.route==="score"&&examComplete()?examScore():m&&(examRunning()||examComplete())?examModule(m):examHome();
 else $("#main").innerHTML=m?(st.mode==="learn"?lessonPage(m):modulePage(m)):st.route==="score"?scorePage():st.route==="check"?checkPage():st.route==="sources"?sourcesPage():st.mode==="learn"?learningHome():st.mode==="route"?routeHome():practiceHome();
 paintPuzzle();updateClock();
};
function exportExam(){const rows=T.rubric.map(r=>[r.name,fmtScore(r.max),levelForPoints(r,manualPoints(r)),fmtScore(manualPoints(r))].join(";"));const content="ДЭ 09.02.07-5-2027 · учебная попытка\nНачало: "+new Date(st.examStarted).toLocaleString("ru-RU")+"\nВремя: "+fmtTime(st.examElapsed||0)+"\nОценка: "+fmtScore(manualTotal())+"/100 (цель 51)\n\nКритерий;Максимум;Позиция 0–2;Баллы\n"+rows.join("\n")+"\n\nРаботы:\n"+T.modules.map(m=>m.name+": "+(st.examArtifacts[m.id]||"не зафиксировано")+"\n"+(st.draft["exam-"+m.id]||"")).join("\n\n");dl("Отчёт_пробного_экзамена.txt",content)}
document.addEventListener("click",ev=>{
 const b=ev.target.closest("button");if(!b)return;
 if(b.dataset.rubricKind){const kind=b.dataset.rubricKind,r=T.rubric.find(r=>r.id===b.dataset.rubricId),level=Number(b.dataset.rubricLevel);if(!r||![0,1,2].includes(level))return;
  if(kind==="manual")updateManual(r.id,level);else if(kind==="plan"){st.plan[r.id]=pointsForLevel(r,level);save();repaint()}else return;
  $('[data-rubric-kind="'+kind+'"][data-rubric-id="'+r.id+'"][data-rubric-level="'+level+'"]')?.focus?.({preventScroll:true});return
 }
 if(b.dataset.mode){enterMode(b.dataset.mode,b.dataset.modeRoute||"home");return}
 if(b.hasAttribute("data-route-next")){let m=T.modules.find(m=>routeEarned(m.id)<planned(m.id));go(m?.id||"score");return}
 if(b.hasAttribute("data-reset-plan")){st.plan=defaultPlan();save();repaint();return}
 if(b.hasAttribute("data-exact-plan")){st.plan=exactPlan();save();repaint();return}
 if(b.hasAttribute("data-export-plan")){dl("План_подготовки.csv","\ufeffКритерий;Максимум;Позиция 0–2;Цель\n"+T.rubric.map(r=>[r.name,fmtScore(r.max),levelForPoints(r,plannedPoints(r)),fmtScore(plannedPoints(r))].join(";")).join("\n")+"\nИтого;100;;"+fmtScore(planSum()),"text/csv;charset=utf-8");return}
 if(b.dataset.gapCheck){const id=b.dataset.gapCheck,g=Object.values(L).flatMap(l=>l.gaps).find(x=>x[0]===id);if(!g)return;const norm=x=>String(x||"").trim().replace(/\s+/g," ").toLowerCase().replace(/;$/,"");st.gapAnswers[id]=$("#gap-"+id).value;const sensitive=id==="api-date";const actual=sensitive?st.gapAnswers[id].trim():norm(st.gapAnswers[id]);const expected=sensitive?g[2]:norm(g[2]);st.gapDone[id]=actual===expected;if(!st.gapDone[id])st.gapAttempts[id]=(st.gapAttempts[id]||0)+1;save();repaint();return}
 if(b.dataset.apiScenario){const s=API_SCENARIOS.find(x=>x[0]===b.dataset.apiScenario);if(!s)return;st.draft.apiScenario=s[0];st.draft.notesPath=s[2];st.draft.notesMethod="GET";st.draft.notesOffline=s[0]==="failure"?"1":"0";st.draft.notesStatus="";st.draft.notesType="";st.draft.notesCount="";delete st.results.notesResponse;delete st.results.notesTest;save();repaint();return}
 if(b.hasAttribute("data-notes-send")){st.results.notesResponse=simulateNotes($("#notesMethod").value,$("#notesPath").value.trim(),$("#notesOffline").checked);delete st.results.notesTest;save();repaint();return}
 if(b.hasAttribute("data-notes-test")){const r=st.results.notesResponse,s=API_SCENARIOS.find(x=>x[0]===st.draft.apiScenario)||API_SCENARIOS[0];if(!r){toast("Сначала отправьте запрос.");return}let ok=r.key===s[0]&&r.status===s[3]&&Number($("#notesStatus").value)===r.status&&$("#notesType").value===s[4];if(s[4]==="array")ok=ok&&Array.isArray(r.body)&&$("#notesCount").value!==""&&Number($("#notesCount").value)===r.body.length&&r.body.every(n=>Object.keys(n).length===4&&typeof n.id==="number"&&typeof n.title_user==="string"&&typeof n.content==="string"&&/^\d{2}\.\d{2}\.\d{4}$/.test(n.formatted_date));else ok=ok&&!Array.isArray(r.body)&&typeof r.body.error==="string";if(ok)st.apiTests[s[0]]=true;st.results.notesTest={pass:ok,text:ok?"PASS · 5 учебных баллов.":"FAIL · сверьте сценарий, HTTP-статус, тип JSON и количество."};save();repaint();return}
 if(b.hasAttribute("data-notes-doc-check")){let a=false;try{a=["http:","https:"].includes(new URL($("#notesDocBase").value).protocol)&&$("#notesDocMethod").value==="GET"&&["/notes","/api/notes"].includes($("#notesDocPath").value.trim())}catch{} const statuses=$("#notesDocStatus").value.match(/\d{3}/g)||[];let c=false;try{const arr=JSON.parse($("#notesDocBody").value),err=JSON.parse($("#notesDocError").value);c=Array.isArray(arr)&&arr.length===0&&typeof err.error==="string"&&err.error.trim()!==""}catch{}const d=/userId/i.test($("#notesDocParam").value)&&[200,400,500].every(x=>statuses.includes(String(x)));const score=2*[a,d,c].filter(Boolean).length;st.results.notesDocs={score,message:[a?"Метод и URL верны.":"Проверьте базовый URL и GET /notes.",d?"Параметр и коды верны.":"Укажите userId и все три кода.",c?"Примеры JSON верны.":"Проверьте пустой массив и объект error."].join(" ")};mark("docs",score);repaint();return}
 if(b.hasAttribute("data-notes-doc-export")){dl("Документация_API.txt",["Базовый URL","Метод","Путь","Параметр","Коды ответа","Пустой массив","Ошибка сервера"].map((x,i)=>x+": "+(["notesDocBase","notesDocMethod","notesDocPath","notesDocParam","notesDocStatus","notesDocBody","notesDocError"].map(k=>st.draft[k]||"")[i])).join("\n"));return}
 if(b.hasAttribute("data-exam-start")){beginExam();return}
 if(b.hasAttribute("data-exam-finish")){requestFinish();return}
 if(b.dataset.examArtifact&&examRunning()){const name=$("#artifactName").value.trim();if(!name){toast("Укажите название сохранённого файла.");return}st.examArtifacts[b.dataset.examArtifact]=name;save();repaint();return}
 if(b.dataset.examDraft){dl("Черновик_"+b.dataset.examDraft+".txt",st.draft["exam-"+b.dataset.examDraft]||"");return}
 if(b.hasAttribute("data-exam-customer")){dl("Заказчики.json",JSON.stringify(D.customers,null,2),"application/json");return}
 if(b.hasAttribute("data-exam-report")&&examComplete()){exportExam();return}
});
document.addEventListener("input",ev=>{const t=ev.target;
 if(t.dataset.gap){st.gapAnswers[t.dataset.gap]=t.value;st.gapDone[t.dataset.gap]=false;save()}
 
 if(t.id==="captcha")paintPuzzle()
});
document.addEventListener("change",ev=>{const t=ev.target;
 if(t.dataset.lessonCheck){st.lessonChecks[t.dataset.lessonCheck]=t.checked;save();repaint()}
 
 if(t.id==="notesOffline"){st.draft.notesOffline=t.checked?"1":"0";save()}
});
if(!normalState.academyMigrated){delete normalState.marks.docs;delete normalState.results.docs;for(const k of Object.keys(normalState.marks))if(/^api\d+$/.test(k))delete normalState.marks[k];normalState.academyMigrated=true;save()}
save();
render();
