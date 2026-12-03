const KEY="ahmedWorld_v1";
const $=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString("en-CA");
const starterTasks=[
 {id:1,title:"مذاكرة مادة اليوم لمدة 25 دقيقة",category:"مذاكرة",done:false,rewarded:false},
 {id:2,title:"مراجعة درس سابق",category:"مذاكرة",done:false,rewarded:false},
 {id:3,title:"ترتيب مكان المذاكرة",category:"حياة",done:false,rewarded:false},
 {id:4,title:"وقت راحة بعيداً عن الشاشة",category:"راحة",done:false,rewarded:false}
];
function load(){
 try{
  const s=JSON.parse(localStorage.getItem(KEY));
  if(s){
   if(s.taskDate!==today()){s.tasks=starterTasks.map(t=>({...t,id:Date.now()+t.id}));s.taskDate=today()}
   if(s.prayerDate!==today()){s.prayers={};s.prayerDate=today()}
   return s;
  }
 }catch(e){}
 return {xp:0,tasks:starterTasks.map(t=>({...t,id:Date.now()+t.id})),taskDate:today(),lessons:[],prayers:{},prayerDate:today(),sessions:0,streak:0,lastActive:""};
}
const state=load();
let localAudioQueue=[];
let localAudioIndex=-1;
state.dailyWird ||= {date:today(),done:false,surah:"1",count:10};
state.azkarDaily ||= {date:today(),type:"morning",target:10,count:0,done:false};
state.customRewards ||= [];
state.azkarCounts ||= {date:today(),counts:{}};
if(state.azkarCounts.date!==today()) state.azkarCounts={date:today(),counts:{}};
if(state.dailyWird.date!==today()) state.dailyWird={date:today(),done:false,surah:"1",count:10};
if(state.azkarDaily.date!==today()) state.azkarDaily={date:today(),type:"morning",target:10,count:0,done:false};
let timerSeconds=1500,timerInitial=1500,timerInterval=null,timerRunning=false,soundOn=true,musicMode="music";
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function level(){return Math.floor(state.xp/100)+1}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2500)}
function sound(){if(!soundOn)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=650;g.gain.setValueAtTime(.06,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.3);o.start();o.stop(c.currentTime+.3)}catch(e){}}
function addXP(amount){const old=level();state.xp+=amount;save();renderStats();if(level()>old){$("levelUpText").textContent=`وصلت للمستوى ${level()}! كل تقدم صغير له قيمة.`;$("levelUp").classList.remove("hidden");sound()}}
function renderStats(){
 const done=state.tasks.filter(t=>t.done).length,total=state.tasks.length,pr=Object.values(state.prayers).filter(Boolean).length;
 ["heroXP","xpValue"].forEach(id=>$(id).textContent=state.xp);
 $("levelTop").textContent=level();$("levelValue").textContent=level();$("xpBar").style.width=(state.xp%100)+"%";
 $("nextLevel").textContent=`${100-state.xp%100} XP للمستوى التالي`;
 $("doneCount").textContent=done;$("taskValue").textContent=`${done}/${total}`;$("progressPercent").textContent=(total?Math.round(done/total*100):0)+"%";
 $("prayerValue").textContent=`${pr}/5`;$("streak").textContent=`${state.streak||0} يوم`;$("weeklySessions").textContent=`${Math.min(state.sessions,5)}/5`;
 $("companionTitle").textContent=done>=3?"يا سلام! أنت تتقدم بثبات!":"أنا مؤمنة بقدرتك!";
 $("companionText").textContent=done>=3?"إنجازاتك النهارده جميلة. خذ استراحة قصيرة لو محتاج.":"ابدأ بمهمة واحدة فقط. البداية هي أصعب خطوة، وبعدها هتلاقي نفسك بتتقدم.";
}
function renderTasks(){
 const draw=(id,limit)=>{const box=$(id);box.innerHTML="";let list=state.tasks.slice();
  if(id==="allTasks"){const filter=$("taskFilter")?.value||"الكل";if(filter==="مكتملة")list=list.filter(t=>t.done);else if(filter==="غير مكتملة")list=list.filter(t=>!t.done);else if(filter!=="الكل")list=list.filter(t=>t.category===filter)}
  if(limit)list=list.slice(0,limit);
  if(!list.length){box.innerHTML='<div class="empty-state">لا توجد مهام في هذا التصنيف. أضف مهمة جديدة أو غيّر الفلتر ✦</div>';return}
  list.forEach(task=>{const row=document.createElement("div");row.className="task-item quest-item"+(task.done?" done":"");
   const check=document.createElement("button");check.className="task-check";check.setAttribute("aria-label",task.done?"إلغاء الإنجاز":"إنجاز المهمة");check.textContent=task.done?"✓":"";check.onclick=()=>toggleTask(task.id);
   const details=document.createElement("div");details.className="quest-task-details";
   const title=document.createElement("span");title.className="task-title";title.textContent=task.title;
   const meta=document.createElement("div");meta.className="quest-task-meta";const cat=document.createElement("span");cat.className="task-category";cat.textContent=task.category;const status=document.createElement("small");status.textContent=task.done?"مكتملة · أحسنت!":"قيد الإنجاز";meta.append(cat,status);details.append(title,meta);
   const actions=document.createElement("div");actions.className="quest-actions";
   const edit=document.createElement("button");edit.className="edit-task";edit.textContent="✎ تعديل";edit.onclick=()=>editTask(task.id);
   const del=document.createElement("button");del.className="delete-task";del.textContent="×";del.setAttribute("aria-label","حذف المهمة");del.onclick=()=>deleteTask(task.id);actions.append(edit,del);
   row.append(check,details,actions);box.appendChild(row);
  });
 };
 draw("allTasks");draw("homeTasks",4);const done=state.tasks.filter(t=>t.done).length,total=state.tasks.length,percent=total?Math.round(done/total*100):0;$ ("questCount").textContent=`${done} من ${total} مهام مكتملة`;$ ("questProgressText").textContent=`${percent}% من مهامك اليوم`;$ ("questProgressBar").style.width=percent+"%";renderStats();
}
function editTask(id){const task=state.tasks.find(t=>t.id===id);if(!task)return;const title=prompt("عدّل عنوان المهمة:",task.title);if(title===null)return;if(!title.trim()){toast("عنوان المهمة لا يمكن أن يكون فارغاً");return}const category=prompt("عدّل التصنيف (مذاكرة / صلاة / راحة / حياة):",task.category);if(category===null)return;const allowed=["مذاكرة","صلاة","راحة","حياة"];task.title=title.trim();task.category=allowed.includes(category.trim())?category.trim():task.category;save();renderTasks();toast("تم تعديل المهمة بنجاح ✨")}
function toggleTask(id){const t=state.tasks.find(x=>x.id===id);if(!t)return;t.done=!t.done;if(t.done&&!t.rewarded){t.rewarded=true;addXP(10);toast("مهمة مكتملة! +10 XP ✨");sound()}save();renderTasks()}
function deleteTask(id){state.tasks=state.tasks.filter(t=>t.id!==id);save();renderTasks()}
function addTask(){const title=$("taskInput").value.trim();if(!title){toast("اكتب اسم المهمة أولاً");return}state.tasks.unshift({id:Date.now(),title,category:$("taskCategory").value,done:false,rewarded:false});$("taskInput").value="";save();renderTasks();toast("تمت إضافة المهمة")}
function showPage(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".nav-link").forEach(a=>a.classList.toggle("active",a.dataset.page===page));const names={home:"أهلاً بعودتك، أيها البطل ♡",quests:"مهماتك تصنع بطولتك",focus:"هنا يبدأ تركيزك",review:"لا تدع ما تعلمته يضيع",schedule:"وازن يومك بطريقتك",prayer:"طمأنينة يومك",worship:"وردك اليومي والأذكار",rewards:"متجر الجوائز",music:"اختر صوت رحلتك"};$("pageTitle").textContent=names[page]||names.home;location.hash=page}
function setupNav(){document.querySelectorAll("[data-page]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();showPage(a.dataset.page)}));document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>showPage(b.dataset.go));const first=location.hash.slice(1);if(first&&$("page-"+first))showPage(first)}
function timerRender(){const m=Math.floor(timerSeconds/60),s=timerSeconds%60;$("timerDisplay").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;const deg=timerInitial?timerSeconds/timerInitial*360:360;$("timerRing").style.background=`conic-gradient(#c29bdc 0deg,#edb2cb ${deg}deg,#f4edf6 ${deg}deg)`}
function stopTimer(){clearInterval(timerInterval);timerInterval=null;timerRunning=false;$("timerStart").textContent="استكمال"}
function finishTimer(){stopTimer();timerSeconds=0;timerRender();$("timerStart").textContent="ابدأ";if(timerInitial>300){state.sessions++;save();addXP(15);toast("أحسنت! انتهت جلسة التركيز +15 XP 🎉")}else toast("استراحة جميلة! ارجع وقت ما تكون جاهز")}
function startTimer(){if(timerRunning){stopTimer();return}if(timerSeconds<=0)timerSeconds=timerInitial;timerRunning=true;$("timerStart").textContent="إيقاف مؤقت";timerInterval=setInterval(()=>{timerSeconds--;timerRender();if(timerSeconds<=0)finishTimer()},1000)}
function setTimer(min){stopTimer();timerInitial=min*60;timerSeconds=timerInitial;$("timerLabel").textContent=min===5?"وقت الراحة":"وقت التركيز";$("timerHint").textContent=min===5?"استعد لجلسة جديدة":"أنت قادر على إنجازها";$("timerStart").textContent="ابدأ";timerRender()}
function addLesson(){const title=$("lessonInput").value.trim();if(!title){toast("اكتب اسم الدرس أولاً");return}const intervals=[1,3,7,14,30],reviews=intervals.map(n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString("en-CA")});state.lessons.unshift({id:Date.now(),title,subject:$("lessonSubject").value,reviews,next:0});$("lessonInput").value="";save();renderReviews();toast("تم تسجيل الدرس وجدولة مراجعاته ✨")}
function renderReviews(){const box=$("reviewList");box.innerHTML="";if(!state.lessons.length){box.innerHTML='<div class="empty-state">سجّل أول درس ذاكرته لتبدأ المراجعة المتباعدة ✧</div>';return}
 state.lessons.forEach(l=>{const due=l.reviews[l.next],row=document.createElement("div");row.className="review-item";const date=document.createElement("div");date.className="review-date";date.textContent=due?new Date(due+"T12:00:00").toLocaleDateString("ar-EG",{day:"numeric",month:"short"}):"مكتمل";const info=document.createElement("div");info.className="review-info";const b=document.createElement("b");b.textContent=l.title;const sm=document.createElement("small");sm.textContent=`${l.subject} · ${due&&due<=today()?"موعد المراجعة الآن":due?"مراجعة قادمة":"أنهيت كل المراجعات"}`;info.append(b,sm);const btn=document.createElement("button");btn.textContent="تمت المراجعة ✓";btn.disabled=!due;btn.style.opacity=due?1:.5;btn.onclick=()=>{l.next++;save();renderReviews();addXP(5);toast("مراجعة ممتازة! +5 XP")};row.append(date,info,btn);box.appendChild(row)});
}
const weeklyDefault=[
 {day:"السبت",subject:"فرنسي",blocks:[["07:00","08:00","فطار وتجهيز اليوم"],["09:00","11:00","درس الفرنسي"],["11:30","12:15","مراجعة الفرنسي"],["16:00","16:25","جلسة مذاكرة خفيفة"],["20:30","21:00","راحة وتجهيز للنوم"]]},
 {day:"الأحد",subject:"راحة",blocks:[["08:00","09:00","بداية هادئة وفطار"],["10:00","11:00","هواية أو وقت عائلي"],["16:00","16:30","ترتيب الأسبوع"],["20:30","21:00","استعداد للنوم"]]},
 {day:"الاثنين",subject:"فلسفة + رياضيات",blocks:[["07:00","08:00","فطار وتجهيز"],["09:00","11:00","درس الفلسفة"],["12:00","14:00","درس الرياضيات"],["16:00","16:30","حل تدريبات قصيرة"],["19:00","19:25","مراجعة خفيفة"]]},
 {day:"الثلاثاء",subject:"إنجليزي",blocks:[["07:00","08:00","فطار وتجهيز"],["09:00","11:00","درس الإنجليزي"],["12:00","12:30","مفردات إنجليزي"],["16:00","16:25","مذاكرة مركزة"],["19:00","19:30","راحة وهواية"]]},
 {day:"الأربعاء",subject:"تاريخ",blocks:[["07:00","08:00","فطار وتجهيز"],["09:00","11:00","درس التاريخ"],["12:00","12:45","تلخيص الأحداث"],["16:00","16:25","مراجعة نقاط الدرس"],["19:00","19:30","وقت حر"]]},
 {day:"الخميس",subject:"علوم متكاملة",blocks:[["07:00","08:00","فطار وتجهيز"],["09:00","11:00","درس العلوم المتكاملة"],["12:00","12:45","فهم المفاهيم وحل أسئلة"],["16:00","16:25","مراجعة خفيفة"],["19:00","19:30","وقت حر"]]},
 {day:"الجمعة",subject:"برمجة",blocks:[["08:00","09:00","بداية هادئة"],["10:00","12:00","درس البرمجة"],["13:00","13:45","تطبيق عملي"],["16:00","16:25","مراجعة الكود"],["19:00","20:00","هواية وراحة"]]}
];
state.weeklyPlan ||= weeklyDefault.map(x=>JSON.parse(JSON.stringify(x)));
function renderSchedule(){const list=$("scheduleList");list.innerHTML=state.weeklyPlan.map((d,i)=>`<article class="schedule-day-card"><header class="schedule-day-head"><div class="schedule-day-name"><span class="day-orb">${["✿","☁","✦","♫","❖","☾","⚡"][i]}</span><div><b>${escapeHtml(d.day)}</b><small>${escapeHtml(d.subject)}</small></div></div><button class="schedule-edit-button" data-edit-day="${i}">✎ تعديل اليوم</button></header><div class="schedule-timeline">${d.blocks.map((b,j)=>`<div class="schedule-block"><span class="schedule-time">${escapeHtml(b[0])}<i></i>${escapeHtml(b[1])}</span><span class="timeline-dot"></span><span class="schedule-activity">${escapeHtml(b[2])}</span><span class="block-index">${String(j+1).padStart(2,"0")}</span></div>`).join("")}</div><div class="schedule-editor hidden" id="scheduleEditor${i}"><div class="editor-heading"><b>تعديل مواعيد ${escapeHtml(d.day)}</b><small>غيّر الوقت أو اسم النشاط من الخانات</small></div><label class="editor-subject">اسم اليوم/المادة<input class="edit-subject" value="${escapeHtml(d.subject)}"></label><div class="schedule-edit-rows">${d.blocks.map((b,j)=>`<div class="schedule-edit-row"><input type="time" class="edit-start" value="${b[0]}" aria-label="بداية النشاط"><span>إلى</span><input type="time" class="edit-end" value="${b[1]}" aria-label="نهاية النشاط"><input class="edit-activity" value="${escapeHtml(b[2])}" aria-label="النشاط"></div>`).join("")}</div><div class="editor-actions"><button class="primary-button" data-save-day="${i}">حفظ التعديلات</button><button class="secondary-button" data-cancel-day="${i}">إلغاء</button><button class="text-button" data-add-block="${i}">＋ إضافة فترة</button></div></div></article>`).join("");
list.querySelectorAll("[data-edit-day]").forEach(b=>b.onclick=()=>{$("scheduleEditor"+b.dataset.editDay).classList.toggle("hidden")});
list.querySelectorAll("[data-cancel-day]").forEach(b=>b.onclick=()=>{$("scheduleEditor"+b.dataset.cancelDay).classList.add("hidden")});
list.querySelectorAll("[data-add-block]").forEach(b=>b.onclick=()=>{const editor=$("scheduleEditor"+b.dataset.addBlock),rows=editor.querySelector(".schedule-edit-rows"),row=document.createElement("div");row.className="schedule-edit-row";row.innerHTML='<input type="time" class="edit-start" value="15:00"><span>إلى</span><input type="time" class="edit-end" value="15:30"><input class="edit-activity" placeholder="اكتب النشاط">';rows.append(row)});
list.querySelectorAll("[data-save-day]").forEach(b=>b.onclick=()=>{const i=Number(b.dataset.saveDay),editor=$("scheduleEditor"+i),subject=editor.querySelector(".edit-subject").value.trim()||"يوم مرن",blocks=[...editor.querySelectorAll(".schedule-edit-row")].map(r=>[r.querySelector(".edit-start").value,r.querySelector(".edit-end").value,r.querySelector(".edit-activity").value.trim()]).filter(x=>x[0]&&x[1]&&x[2]);if(!blocks.length){toast("أضف فترة واحدة على الأقل");return}state.weeklyPlan[i].subject=subject;state.weeklyPlan[i].blocks=blocks;save();renderSchedule();toast("تم حفظ جدول اليوم ✨")});}
const prayerNames=["الفجر","الظهر","العصر","المغرب","العشاء"];
function renderPrayers(){const box=$("prayerList");box.innerHTML="";prayerNames.forEach((p,i)=>{const b=document.createElement("button");b.className="prayer-check"+(state.prayers[p]?" checked":"");b.innerHTML=`<span>${["☀","◉","☼","🌇","☾"][i]}</span><b>${p}</b><small>${state.prayers[p]?"تم التسجيل":"اضغط للتسجيل"}</small>`;b.onclick=()=>{state.prayers[p]=!state.prayers[p];save();renderPrayers()};box.appendChild(b)});const count=Object.values(state.prayers).filter(Boolean).length;$("prayerProgress").textContent=Math.round(count/5*100)+"%";$("prayerDate").textContent=new Date().toLocaleDateString("ar-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"});renderStats()}
function createPetals(){for(let i=0;i<18;i++){const p=document.createElement("i");p.className="petal";p.style.left=Math.random()*100+"%";p.style.animationDuration=9+Math.random()*13+"s";p.style.animationDelay=-Math.random()*18+"s";p.style.opacity=.25+Math.random()*.5;$("petals").appendChild(p)}}
/* ================= MUSIC PLAYER — full-length playback ================= */
const YT_KEY_STORE="ahmedWorld_ytKey";
const mp={queue:[],index:-1,engine:null,yt:null,ytLoading:null,ytState:-1,seeking:false,volume:80,localUrls:[]};
function getYTKey(){try{return localStorage.getItem(YT_KEY_STORE)||""}catch(e){return ""}}
function setYTKey(v){try{v?localStorage.setItem(YT_KEY_STORE,v):localStorage.removeItem(YT_KEY_STORE)}catch(e){}}
function fmtTime(s){if(!isFinite(s)||s<0)s=0;s=Math.floor(s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function decodeEntities(s){const t=document.createElement("textarea");t.innerHTML=s||"";return t.value}
function setRangeFill(r){r.style.setProperty("--p",((r.value-r.min)/(r.max-r.min)*100)+"%")}

function setupMusic(){
 document.querySelectorAll(".music-tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".music-tab").forEach(x=>x.classList.toggle("active",x===b));musicMode=b.dataset.mode;$("musicSearchArea").classList.toggle("hidden",musicMode!=="music");$("quranSearchArea").classList.toggle("hidden",musicMode!=="quran");$("resultTitle").textContent=musicMode==="music"?"نتائج البحث":"السور المتاحة";$("resultCount").textContent="";$("musicResults").innerHTML=musicMode==="music"?'<div class="empty-state">اكتب اسم أغنية للبحث عنها 🎧</div>':'<div class="empty-state">اختر السورة والقارئ ثم اضغط استمع</div>'});
 $("musicSearch").onclick=searchMusic;$("musicQuery").addEventListener("keydown",e=>{if(e.key==="Enter")searchMusic()});
 loadSurahs();$("playQuran").onclick=playQuran;
 $("loadFullTrack").onclick=loadFullTrack;$("fullTrackUrl").addEventListener("keydown",e=>{if(e.key==="Enter")loadFullTrack()});
 $("localMP3Input").addEventListener("change",loadLocalFiles);
 $("ytKeyInput").value=getYTKey();
 $("saveYTKey").onclick=()=>{const v=$("ytKeyInput").value.trim();if(!v){toast("الصق المفتاح الأول");return}setYTKey(v);updateSearchModeNote();$("ytSettings").open=false;toast("تم الحفظ — البحث هيشغّل الأغاني كاملة 🎧")};
 $("clearYTKey").onclick=()=>{setYTKey("");$("ytKeyInput").value="";updateSearchModeNote();toast("تم مسح المفتاح")};
 const audio=$("audioPlayer");audio.volume=mp.volume/100;
 audio.addEventListener("ended",()=>{if(mp.engine==="audio")nextTrack(true)});
 audio.addEventListener("error",()=>{if(mp.engine==="audio"&&audio.getAttribute("src"))$("audioStatus").textContent="تعذر تشغيل المقطع"});
 ["play","pause","playing"].forEach(ev=>audio.addEventListener(ev,syncPlayerUI));
 $("npPlay").onclick=togglePlay;$("npPrev").onclick=prevTrack;$("npNext").onclick=()=>nextTrack(false);
 const seek=$("npSeek");
 seek.addEventListener("input",()=>{mp.seeking=true;$("npCur").textContent=fmtTime(getDur()*seek.value/1000);setRangeFill(seek)});
 seek.addEventListener("change",()=>{const d=getDur();if(d)seekTo(d*seek.value/1000);mp.seeking=false});
 const vol=$("npVol");setRangeFill(vol);
 vol.addEventListener("input",()=>{mp.volume=Number(vol.value);audio.volume=mp.volume/100;if(mp.yt&&mp.yt.setVolume)mp.yt.setVolume(mp.volume);setRangeFill(vol)});
 $("dockPlay").onclick=togglePlay;$("dockNext").onclick=()=>nextTrack(false);$("dockOpenMusic").onclick=()=>showPage("music");
 setInterval(tick,500);updateSearchModeNote();syncPlayerUI();
}
function updateSearchModeNote(){const has=!!getYTKey(),n=$("searchModeNote");n.className="search-mode-note "+(has?"is-full":"is-preview");n.innerHTML=has?"✓ البحث شغّال من YouTube — الأغاني بتشتغل <b>كاملة</b> جوه المشغّل.":"البحث الحالي من iTunes وبيدي <b>معاينة 30 ثانية</b> بس. عشان تشغّل نتائج البحث كاملة، افتح «تشغيل نتائج البحث كاملة» وأضف مفتاح YouTube (مرة واحدة)."}

/* ---- YouTube IFrame player ---- */
function loadYTApi(){
 if(mp.ytLoading)return mp.ytLoading;
 mp.ytLoading=new Promise((resolve,reject)=>{
  if(window.YT&&window.YT.Player){resolve();return}
  const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(prev)prev();resolve()};
  const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{mp.ytLoading=null;reject(new Error("yt"))};document.head.appendChild(s);
 }).then(()=>new Promise(resolve=>{
  mp.yt=new YT.Player("ytPlayer",{width:"100%",height:"100%",playerVars:{rel:0,playsinline:1,modestbranding:1},events:{
   onReady:()=>{mp.yt.setVolume(mp.volume);resolve()},
   onStateChange:e=>{if(mp.engine!=="youtube")return;mp.ytState=e.data;
    if(e.data===1){const t=mp.queue[mp.index];if(t&&t.needsTitle&&mp.yt.getVideoData){const vd=mp.yt.getVideoData();if(vd&&vd.title){t.title=vd.title;t.artist=vd.author||"YouTube";t.needsTitle=false;setNowPlaying(t)}}}
    if(e.data===0)nextTrack(true);syncPlayerUI()},
   onError:()=>{if(mp.engine!=="youtube")return;toast("المقطع ده صاحبه مانع تشغيله خارج YouTube — هننتقل للي بعده");setTimeout(()=>nextTrack(true),900)}
  }});
 }));
 return mp.ytLoading;
}
function showYT(on){$("ytWrap").classList.toggle("hidden",!on);$("vinylStage").classList.toggle("hidden",on)}

/* ---- unified engine ---- */
function getCur(){if(mp.engine==="youtube"&&mp.yt&&mp.yt.getCurrentTime)return mp.yt.getCurrentTime()||0;if(mp.engine==="audio")return $("audioPlayer").currentTime||0;return 0}
function getDur(){if(mp.engine==="youtube"&&mp.yt&&mp.yt.getDuration)return mp.yt.getDuration()||0;if(mp.engine==="audio"){const d=$("audioPlayer").duration;return isFinite(d)?d:0}return 0}
function seekTo(s){if(mp.engine==="youtube"&&mp.yt)mp.yt.seekTo(s,true);else if(mp.engine==="audio")$("audioPlayer").currentTime=s}
function isPlaying(){if(mp.engine==="youtube")return mp.ytState===1||mp.ytState===3;if(mp.engine==="audio")return !$("audioPlayer").paused;return false}
function tick(){const c=getCur(),d=getDur(),seek=$("npSeek");if(!mp.seeking){seek.value=d?Math.round(c/d*1000):0;setRangeFill(seek);$("npCur").textContent=fmtTime(c)}$("npDur").textContent=fmtTime(d);$("dockProgress").style.width=(d?c/d*100:0)+"%";if(mp.engine==="youtube")syncPlayerUI()}
function syncPlayerUI(){const p=isPlaying();$("npPlay").textContent=p?"⏸":"▶";$("dockPlay").textContent=p?"⏸":"▶";$("dockPlay").classList.toggle("playing",p);$("playerPanel").classList.toggle("playing",p);$("globalAudioDock").classList.toggle("is-playing",p);if(mp.index>=0&&!mp.ended)$("audioStatus").textContent=p?(mp.engine==="youtube"?"يعمل كاملاً عبر YouTube":"يعمل الآن"):"متوقف مؤقتاً"}
function setNowPlaying(t){
 $("nowTitle").textContent=t.title||"مقطع صوتي";$("nowArtist").textContent=t.artist||"";
 const badge=$("npBadge");badge.textContent=t.badge||"";badge.className="np-badge"+(t.full?" is-full":"");
 const label=$("albumArt"),panel=$("playerPanel"),cover=$("dockCover");
 if(t.art){const u=`url("${t.art}")`;label.style.backgroundImage=u;label.classList.add("has-art");panel.style.setProperty("--np-art",u);cover.style.backgroundImage=u;cover.classList.add("has-art")}
 else{label.style.backgroundImage="";label.classList.remove("has-art");panel.style.removeProperty("--np-art");cover.style.backgroundImage="";cover.classList.remove("has-art")}
 $("localPlaylistLabel").textContent=`${mp.index+1} / ${mp.queue.length} في القائمة`;
 $("dockTitle").textContent=t.title||"";$("dockArtist").textContent=t.artist||"";
 document.querySelectorAll(".music-result").forEach(r=>r.classList.toggle("active",r.dataset.qid===t.qid));
}
async function playIndex(i){
 if(i<0){toast("ده أول مقطع في القائمة");return}
 if(i>=mp.queue.length)return;
 mp.index=i;mp.ended=false;const t=mp.queue[i],audio=$("audioPlayer");setNowPlaying(t);
 if(t.type==="youtube"){
  audio.pause();mp.engine="youtube";mp.ytState=-1;showYT(true);$("audioStatus").textContent="جاري التحميل…";
  try{await loadYTApi();if(mp.queue[mp.index]!==t)return;mp.yt.setVolume(mp.volume);mp.yt.loadVideoById(t.videoId)}
  catch(e){$("audioStatus").textContent="تعذر تحميل YouTube";toast("تعذر تحميل مشغّل YouTube. افتح الموقع عبر Live Server (مش من الملف مباشرة) وتأكد من الإنترنت.")}
 }else{
  if(mp.yt&&mp.yt.stopVideo)mp.yt.stopVideo();mp.ytState=-1;mp.engine="audio";showYT(false);
  audio.src=t.src;audio.volume=mp.volume/100;audio.play().catch(()=>{toast("اضغط ▶ للسماح بالتشغيل");syncPlayerUI()});
 }
 syncPlayerUI();
}
function togglePlay(){
 if(mp.index<0){showPage("music");toast("اختار أغنية أو سورة الأول 🎧");return}
 if(mp.ended){playIndex(mp.engine==="audio"&&mp.queue[mp.index]&&mp.queue[mp.index].group==="quran"?0:mp.index);return}
 if(mp.engine==="youtube"){if(!mp.yt)return;isPlaying()?mp.yt.pauseVideo():mp.yt.playVideo()}
 else{const a=$("audioPlayer");a.paused?a.play().catch(()=>toast("اضغط تاني للسماح بالصوت")):a.pause()}
}
function prevTrack(){if(mp.index<0)return;if(getCur()>4){seekTo(0);return}playIndex(mp.index-1)}
function nextTrack(auto){
 if(mp.index<mp.queue.length-1){playIndex(mp.index+1);return}
 if(!auto){toast("ده آخر مقطع في القائمة");return}
 syncPlayerUI();mp.ended=true;const last=mp.queue[mp.index];
 if(last&&last.group==="quran"){$("audioStatus").textContent="اكتملت السورة ✓";toast("تمت تلاوة السورة كاملة الحمد لله")}
 else $("audioStatus").textContent="انتهت قائمة التشغيل";
}

/* ---- sources ---- */
function itunesSearchJSONP(term){return new Promise((resolve,reject)=>{const callback="ahmedMusicJSONP_"+Date.now()+"_"+Math.floor(Math.random()*10000);const script=document.createElement("script");const timer=setTimeout(()=>finish(new Error("timeout")),15000);function finish(err,data){clearTimeout(timer);delete window[callback];script.remove();err?reject(err):resolve(data)}window[callback]=data=>finish(null,data);script.onerror=()=>finish(new Error("network"));script.src="https://itunes.apple.com/search?"+new URLSearchParams({term,entity:"song",limit:"20",country:"EG",callback});document.head.appendChild(script)})}
async function searchMusic(){
 const q=$("musicQuery").value.trim();if(!q){toast("اكتب اسم الأغنية للبحث");return}
 const box=$("musicResults");box.innerHTML='<div class="empty-state">جاري البحث... ✧</div>';$("resultCount").textContent="";
 const key=getYTKey();
 if(key){
  try{
   const r=await fetch("https://www.googleapis.com/youtube/v3/search?"+new URLSearchParams({part:"snippet",type:"video",videoEmbeddable:"true",videoCategoryId:"10",maxResults:"15",q,key}));
   const d=await r.json();if(!r.ok||d.error)throw new Error((d.error&&d.error.message)||"yt");
   const items=(d.items||[]).filter(x=>x.id&&x.id.videoId).map(x=>{const th=x.snippet.thumbnails||{};return{qid:"yt-"+x.id.videoId,type:"youtube",videoId:x.id.videoId,title:decodeEntities(x.snippet.title),artist:decodeEntities(x.snippet.channelTitle),art:(th.medium||th.high||th.default||{}).url||"",badge:"YouTube · كاملة",full:true}});
   renderResults(items);return;
  }catch(e){toast("مفتاح YouTube مش شغال حالياً — هعرض معاينات iTunes بدلاً منه")}
 }
 try{
  const data=await itunesSearchJSONP(q);
  const items=(data.results||[]).filter(t=>t.previewUrl).map(t=>({qid:"it-"+t.trackId,type:"audio",src:t.previewUrl,title:t.trackName||"مقطع صوتي",artist:t.artistName||"فنان غير معروف",art:t.artworkUrl100?t.artworkUrl100.replace("100x100","600x600"):"",badge:"معاينة 30 ثانية",full:false}));
  renderResults(items);
 }catch(e){box.innerHTML='<div class="empty-state">البحث لم يتصل هذه المرة. شغّل الموقع عبر Live Server وتأكد من الإنترنت، ثم أعد البحث.</div>';toast("تعذر الاتصال بمصدر البحث")}
}
function renderResults(items){
 const box=$("musicResults");$("resultCount").textContent=`${items.length} نتيجة`;
 if(!items.length){box.innerHTML='<div class="empty-state">لا توجد نتائج. جرّب اسم الفنان أو كتابة مختلفة.</div>';return}
 box.innerHTML="";
 items.forEach((t,i)=>{
  const row=document.createElement("div");row.className="music-result";row.dataset.qid=t.qid;
  let thumb;if(t.art){thumb=document.createElement("img");thumb.src=t.art;thumb.alt="";thumb.loading="lazy"}else{thumb=document.createElement("div");thumb.className="result-placeholder";thumb.textContent="♫"}
  const info=document.createElement("div");info.className="result-info";const b=document.createElement("b");b.textContent=t.title;const s=document.createElement("small");s.textContent=t.artist;info.append(b,s);
  const actions=document.createElement("div");actions.className="result-actions";
  const tag=document.createElement("span");tag.className="result-tag"+(t.full?" is-full":"");tag.textContent=t.full?"كاملة":"30 ث";
  const play=document.createElement("button");play.className="result-play";play.textContent="▶";play.title=t.full?"تشغيل كامل":"تشغيل المعاينة";play.onclick=()=>{mp.queue=items;playIndex(i)};
  actions.append(tag,play);
  if(!t.full){const a=document.createElement("a");a.className="result-yt";a.href="https://www.youtube.com/results?search_query="+encodeURIComponent(t.artist+" "+t.title);a.target="_blank";a.rel="noopener";a.textContent="كاملة ↗";a.title="افتح الأغنية كاملة على YouTube";actions.append(a)}
  row.append(thumb,info,actions);row.ondblclick=()=>play.click();box.append(row);
 });
 const cur=mp.queue[mp.index];if(cur)document.querySelectorAll(".music-result").forEach(r=>r.classList.toggle("active",r.dataset.qid===cur.qid));
}
function loadFullTrack(){
 const raw=$("fullTrackUrl").value.trim();if(!raw){toast("الصق رابط فيديو YouTube أولاً");return}
 let id="";try{const u=new URL(raw);if(u.hostname.includes("youtu.be"))id=u.pathname.slice(1).split("/")[0];else if(u.hostname.includes("youtube.com")){id=u.searchParams.get("v")||u.pathname.split("/").filter(x=>x)[1]||""}}catch(e){}
 if(!/^[a-zA-Z0-9_-]{11}$/.test(id)){toast("الرابط غير واضح. استخدم رابط YouTube لفيديو عادي");return}
 mp.queue=[{qid:"yt-"+id,type:"youtube",videoId:id,title:"فيديو من YouTube",artist:"جاري جلب الاسم…",art:`https://i.ytimg.com/vi/${id}/mqdefault.jpg`,badge:"YouTube · كاملة",full:true,needsTitle:true}];
 $("fullTrackUrl").value="";playIndex(0);
}
function loadLocalFiles(e){
 const files=Array.from(e.target.files||[]);if(!files.length)return;
 mp.localUrls.forEach(u=>URL.revokeObjectURL(u));mp.localUrls=[];
 mp.queue=files.map((f,i)=>{const url=URL.createObjectURL(f);mp.localUrls.push(url);return{qid:"local-"+i+"-"+f.name,type:"audio",src:url,title:f.name.replace(/\.[^.]+$/,""),artist:"ملف من جهازك",badge:"ملف محلي · كامل",full:true}});
 playIndex(0);toast(`تم تحميل ${files.length} ملف صوتي 🎵`);e.target.value="";
}
async function loadSurahs(){const select=$("surahSelect");try{const r=await fetch("https://api.alquran.cloud/v1/surah");const d=await r.json();d.data.forEach(s=>{const o=document.createElement("option");o.value=s.number;o.textContent=`${s.number}. ${s.name}`;select.appendChild(o)})}catch(e){for(let i=1;i<=114;i++){const o=document.createElement("option");o.value=i;o.textContent=`السورة ${i}`;select.appendChild(o)}}}
async function playQuran(){
 const surah=$("surahSelect").value||"1",reciter=$("reciterSelect").value;$("audioStatus").textContent="تحميل آيات السورة…";
 try{
  const r=await fetch(`https://api.alquran.cloud/v1/surah/${surah}/${reciter}`);if(!r.ok)throw new Error("network");
  const d=await r.json();const ayahs=((d.data&&d.data.ayahs)||[]).filter(a=>a.audio);if(!ayahs.length)throw new Error("no audio");
  const sName=$("surahSelect").selectedOptions[0].textContent,rName=$("reciterSelect").selectedOptions[0].textContent;
  mp.queue=ayahs.map((a,i)=>({qid:`q-${surah}-${i}`,type:"audio",src:a.audio,title:sName,artist:`${rName} · الآية ${i+1} من ${ayahs.length}`,badge:"تلاوة كاملة",full:true,group:"quran"}));
  await playIndex(0);toast("بدأ تشغيل السورة كاملة، آية وراء آية.");
 }catch(e){$("audioStatus").textContent="تعذر التحميل";toast("تعذر جلب التلاوة. تحقق من الإنترنت وحاول مرة أخرى.")}
}

function init(){const d=new Date();$("todayDate").textContent=d.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});$("prayerDate").textContent=d.toLocaleDateString("ar-EG");setupNav();createPetals();renderTasks();renderReviews();renderSchedule();renderPrayers();setupMusic();setupWorship();setupAzkarLibrary();setupRewards();setupPrayerTimes();timerRender();$("addTask").onclick=addTask;$("taskFilter").onchange=renderTasks;$("taskInput").addEventListener("keydown",e=>{if(e.key==="Enter")addTask()});$("addLesson").onclick=addLesson;$("lessonInput").addEventListener("keydown",e=>{if(e.key==="Enter")addLesson()});$("timerStart").onclick=startTimer;$("timerReset").onclick=()=>setTimer(timerInitial/60);document.querySelectorAll(".mode-button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".mode-button").forEach(x=>x.classList.toggle("selected",x===b));setTimer(Number(b.dataset.minutes))});$("closeLevelUp").onclick=()=>$("levelUp").classList.add("hidden");$("soundToggle").onclick=()=>{soundOn=!soundOn;$("soundToggle").textContent=soundOn?"♫":"♪";toast(soundOn?"المؤثرات مفعلة":"المؤثرات صامتة")};$("resetDay").onclick=()=>{if(confirm("إعادة مهام اليوم إلى القائمة الافتراضية؟")){state.tasks=starterTasks.map(t=>({...t,id:Date.now()+Math.random()}));state.taskDate=today();save();renderTasks();toast("تم تجهيز مهام اليوم")}};save()}
document.addEventListener("DOMContentLoaded",init);
const rewardCatalog=[{id:"break",title:"استراحة ممتعة",desc:"وقت للراحة أو هواية تحبها",cost:50,icon:"☕"},{id:"game",title:"وقت لعبة",desc:"جلسة ترفيه متوازنة",cost:100,icon:"🎮"},{id:"art",title:"مكافأة إبداع",desc:"رسم أو نشاط إبداعي",cost:150,icon:"🎨"},{id:"choice",title:"مكافأتك المميزة",desc:"اختر شيئاً لطيفاً لنفسك",cost:200,icon:"🌟"}];
async function setupWorship(){const sel=$("dailySurah");try{const r=await fetch("https://api.alquran.cloud/v1/surah"),d=await r.json();sel.innerHTML=d.data.map(x=>`<option value="${x.number}">${x.number} — ${x.name}</option>`).join("")}catch(e){sel.innerHTML='<option value="1">الفاتحة</option>'}$("loadDailyQuran").onclick=loadDailyWird;$ ("finishQuranWird").onclick=finishWird;$("startAzkar").onclick=startAzkar;$("azkarTap").onclick=tapAzkar;$("resetAzkarToday").onclick=()=>{if(!state.azkarDaily.done){state.azkarDaily.count=0;save();renderAzkar()}};renderWirdStatus();renderAzkar()}
async function loadDailyWird(){const surah=$("dailySurah").value||"1",count=Number($("dailyAyahCount").value)||10;state.dailyWird.surah=surah;state.dailyWird.count=count;save();const box=$("dailyQuranText");box.innerHTML='<div class="empty-state">جاري تحميل الآيات…</div>';try{const r=await fetch(`https://api.alquran.cloud/v1/surah/${surah}`),d=await r.json();const ayahs=d.data.ayahs.slice(0,count);box.innerHTML=ayahs.map(a=>`<p class="quran-ayah">${a.text} <span>﴿${a.numberInSurah}﴾</span></p>`).join("");renderWirdStatus()}catch(e){box.innerHTML='<div class="empty-state">تعذر تحميل الآيات. تحقق من الإنترنت.</div>'}}
function renderWirdStatus(){const done=state.dailyWird.done;$ ("quranProgressLabel").textContent=done?"ورد اليوم مكتمل — يتجدد غداً":"اقرأ وردك ثم سجّل الإكمال";$("finishQuranWird").disabled=done;$("loadDailyQuran").disabled=done}
function finishWird(){if(state.dailyWird.done)return;state.dailyWird.done=true;save();renderWirdStatus();addXP(20);toast("بارك الله فيك! تم تسجيل ورد اليوم +20 XP")}
function startAzkar(){state.azkarDaily.type=$("azkarType").value;state.azkarDaily.target=Number($("azkarTarget").value)||10;state.azkarDaily.count=0;state.azkarDaily.done=false;save();renderAzkar()}
function renderAzkar(){const a=state.azkarDaily;const sample={morning:["سبحان الله وبحمده","ذكر عظيم يُقال في الصباح، ومن الأذكار الواردة مئة مرة."],evening:["أعوذ بكلمات الله التامات من شر ما خلق","ذكر مسائي للاستعاذة بالله من الشر، ورد ثلاث مرات في المساء."],afterPrayer:["أستغفر الله (ثلاثًا)، اللهم أنت السلام ومنك السلام، تباركت يا ذا الجلال والإكرام","من الذكر الوارد عقب الصلاة."],beforeStudy:["رَبِّ زِدْنِي عِلْمًا","دعاء قرآني من سورة طه (114) لطلب زيادة العلم؛ ليس صيغة مخصوصة ثابتة للمذاكرة."],general:["سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر","كلمات ذكر عظيمة، قلها بما تيسر دون تكلف عدد محدد."],sleep:["باسمك اللهم أموت وأحيا","من الذكر الوارد عند النوم."]};const item=sample[a.type]||sample.morning;$ ("azkarText").textContent=item[0];$ ("azkarNote").textContent=item[1];$ ("azkarCount").textContent=a.count;$ ("azkarTargetLabel").textContent="/ "+a.target;$ ("azkarTap").disabled=a.done||a.target<=0;$ ("azkarTap").textContent=a.done?"تم إكمال ورد اليوم ✓":"اضغط بعد الذكر ✿";$ ("azkarProgressLabel").textContent=a.done?"أكملت ورد اليوم — تتجدد غداً":`التقدم: ${a.count} من ${a.target}`}
function tapAzkar(){const a=state.azkarDaily;if(a.done)return;a.count++;if(a.count>=a.target){a.count=a.target;a.done=true;save();renderAzkar();addXP(10);toast("أتممت ورد الأذكار +10 XP")}else{save();renderAzkar()}}
const azkarLibrary={
 morning:{intro:"أذكار الصباح — يفضل قولها في أول النهار. اختر ما تيسر وداوم برفق.",items:[
 {id:"m-ayat",title:"آية الكرسي",text:"اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",repeat:1,meaning:"تقرير توحيد الله وكمال حياته وعلمه وقدرته. (البقرة: 255)"},
 {id:"m-3quls",title:"سور الإخلاص والفلق والناس",text:"اقرأ سورة الإخلاص، ثم سورة الفلق، ثم سورة الناس — كل سورة كاملة.",repeat:3,meaning:"من أذكار الصباح والمساء الواردة؛ تكرر السور الثلاث ثلاث مرات."},
 {id:"m-sayyid",title:"سيد الاستغفار",text:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",repeat:1,meaning:"اعتراف بربوبية الله ونعمه وطلب المغفرة. ورد في صحيح البخاري."},
 {id:"m-protection",title:"بسم الله الذي لا يضر",text:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ.",repeat:3,meaning:"ذكر يتضمن التوكل والاستعاذة بالله؛ ورد ثلاث مرات صباحًا ومساءً."},
 {id:"m-become",title:"أصبحنا وأصبح الملك لله",text:"أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.",repeat:1,meaning:"تجديد الحمد والتوحيد مع بداية النهار. (ورد في صحيح مسلم أصل الذكر)"},
 {id:"m-100",title:"سبحان الله وبحمده",text:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.",repeat:100,meaning:"تنزيه الله مع حمده؛ ورد فضل هذا الذكر في الصحيحين."}]},
 evening:{intro:"أذكار المساء — تقال في المساء، ويُراعى اختلاف ألفاظ الصباح والمساء في بعض الأذكار.",items:[
 {id:"e-ayat",title:"آية الكرسي",text:"اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَهُوَ الْعَلِيُّ الْعَظِيمُ",repeat:1,meaning:"توحيد الله وكمال صفاته. (البقرة: 255)"},
 {id:"e-3quls",title:"سور الإخلاص والفلق والناس",text:"اقرأ سورة الإخلاص، ثم سورة الفلق، ثم سورة الناس — كل سورة كاملة.",repeat:3,meaning:"من أذكار الصباح والمساء الواردة."},
 {id:"e-sayyid",title:"سيد الاستغفار",text:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",repeat:1,meaning:"طلب المغفرة مع الاعتراف بالنعمة والذنب. (البخاري)"},
 {id:"e-protection",title:"بسم الله الذي لا يضر",text:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ.",repeat:3,meaning:"ذكر حماية وتوكل، ثلاث مرات صباحًا ومساءً."},
 {id:"e-creation",title:"أعوذ بكلمات الله التامات",text:"أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.",repeat:3,meaning:"استعاذة بالله من الشرور؛ ورد في صحيح مسلم."},
 {id:"e-evening",title:"أمسينا وأمسى الملك لله",text:"أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.",repeat:1,meaning:"حمد وتوحيد مع بداية المساء."}]},
 afterPrayer:{intro:"أذكار عقب الصلاة المفروضة — اذكرها بعد السلام، ويمكنك تسجيل كل مجموعة عند الانتهاء.",items:[
 {id:"p-ist",title:"الاستغفار والسلام",text:"أَسْتَغْفِرُ اللَّهَ (ثلاث مرات). اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.",repeat:1,meaning:"الاستغفار ثم سؤال السلام من الله؛ ورد في صحيح مسلم."},
 {id:"p-sub",title:"التسبيح",text:"سُبْحَانَ اللَّهِ.",repeat:33,meaning:"تنزيه الله عن كل نقص. 33 مرة عقب الصلاة."},
 {id:"p-ham",title:"التحميد",text:"الْحَمْدُ لِلَّهِ.",repeat:33,meaning:"الثناء على الله وحمده على نعمه. 33 مرة عقب الصلاة."},
 {id:"p-tak",title:"التكبير",text:"اللَّهُ أَكْبَرُ.",repeat:33,meaning:"الله أعظم من كل شيء. 33 مرة عقب الصلاة."},
 {id:"p-tahlil",title:"تمام المئة",text:"لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.",repeat:1,meaning:"يقال لإتمام المئة بعد التسبيح والتحميد والتكبير. ورد في صحيح مسلم."},
 {id:"p-ayat",title:"آية الكرسي",text:"اقرأ آية الكرسي كاملة من سورة البقرة (255).",repeat:1,meaning:"من الأذكار الواردة عقب الصلاة."}]},
 beforeStudy:{intro:"تهيئة قبل المذاكرة: هذه أدعية قرآنية وأدعية عامة بمعانٍ طيبة؛ لا يوجد دعاء مخصوص ثابت باسم دعاء المذاكرة.",items:[
 {id:"s-rabbi",title:"رب زدني علمًا",text:"رَبِّ زِدْنِي عِلْمًا.",repeat:1,meaning:"يا رب، زدني علمًا نافعًا. آية من سورة طه (114)، يمكنك قولها قبل الدراسة."},
 {id:"s-musa",title:"دعاء انشراح الصدر",text:"رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي.",repeat:1,meaning:"سؤال الله سعة الصدر وتيسير الأمر. من دعاء موسى في سورة طه (25–26)، وليس صيغة مخصصة للدراسة."},
 {id:"s-benefit",title:"دعاء العلم النافع",text:"اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا.",repeat:1,meaning:"دعاء بطلب العلم الذي ينفع. ورد ضمن دعاء بعد صلاة الصبح في حديث."},
 {id:"s-own",title:"ادعُ بكلامك",text:"يا رب، فهمني ما أدرسه، وبارك لي في وقتي، وارزقني التركيز والعمل بما تعلمت.",repeat:1,meaning:"دعاء مباح بصياغة شخصية؛ لا ننسبه إلى حديث مخصوص."}]},
 general:{intro:"أذكار عامة قصيرة تستطيع قولها في أوقات مختلفة دون تخصيص عدد أو وقت إلا حيث ورد.",items:[
 {id:"g-tas",title:"سبحان الله وبحمده",text:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.",repeat:100,meaning:"تنزيه الله وحمده؛ ورد فضل تكرارها مئة مرة."},
 {id:"g-ist",title:"الاستغفار",text:"أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.",repeat:1,meaning:"طلب المغفرة والرجوع إلى الله."},
 {id:"g-tahl",title:"التهليل",text:"لَا إِلَهَ إِلَّا اللَّهُ.",repeat:1,meaning:"إفراد الله بالعبادة."},
 {id:"g-haw",title:"الحوقلة",text:"لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.",repeat:1,meaning:"إقرار بأن القوة والتوفيق من الله والاستعانة به."},
 {id:"g-salah",title:"الصلاة على النبي ﷺ",text:"اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ.",repeat:1,meaning:"دعاء بالصلاة والسلام على النبي ﷺ."}]},
 sleep:{intro:"أذكار النوم المختارة؛ اقرأها قبل أن تنام بما تيسر.",items:[
 {id:"n-ayat",title:"آية الكرسي",text:"اقرأ آية الكرسي كاملة من سورة البقرة (255).",repeat:1,meaning:"وردت في ذكر النوم في صحيح البخاري."},
 {id:"n-3quls",title:"الإخلاص والفلق والناس",text:"اقرأ سورة الإخلاص والفلق والناس، وانفث في كفيك وامسح ما استطعت من جسدك.",repeat:3,meaning:"من هدي النبي ﷺ عند النوم، ورد في صحيح البخاري."},
 {id:"n-last",title:"آخر آيتين من سورة البقرة",text:"اقرأ آخر آيتين من سورة البقرة (286–285).",repeat:1,meaning:"ورد فضلهما في الصحيحين."},
 {id:"n-dua",title:"باسمك ربي وضعت جنبي",text:"بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ.",repeat:1,meaning:"ذكر وارد عند الاضطجاع للنوم."}]}
};
function setupAzkarLibrary(){document.querySelectorAll("[data-azkar-category]").forEach(btn=>btn.onclick=()=>{document.querySelectorAll("[data-azkar-category]").forEach(b=>b.classList.toggle("active",b===btn));renderAzkarLibrary(btn.dataset.azkarCategory)});renderAzkarLibrary("morning")}
function renderAzkarLibrary(category){const data=azkarLibrary[category];if(!data)return;$("azkarCategoryIntro").textContent=data.intro;const list=$("azkarLibraryList");list.innerHTML=data.items.map(item=>{const count=state.azkarCounts.counts[item.id]||0;const target=item.repeat;const done=count>=target;return `<article class="azkar-entry ${done?"is-done":""}"><div class="azkar-entry-head"><span class="azkar-entry-tag">${target===1?"مرة واحدة":`${target} مرات`}</span><h4>${escapeHtml(item.title)}</h4></div><p class="azkar-entry-text">${escapeHtml(item.text)}</p><p class="azkar-entry-meaning"><b>المعنى:</b> ${escapeHtml(item.meaning)}</p><div class="azkar-entry-actions"><span class="azkar-entry-count">${count} / ${target} ${done?"✓ مكتمل":""}</span><button class="primary-button" data-azkar-count="${item.id}" ${done?"disabled":""}>${done?"اكتمل اليوم ✓":"سجّل الذكر +1"}</button><button class="secondary-button" data-azkar-reset="${item.id}" aria-label="إعادة عدّ الذكر">إعادة</button></div></article>`}).join("");list.querySelectorAll("[data-azkar-count]").forEach(btn=>btn.onclick=()=>{const id=btn.dataset.azkarCount;const item=data.items.find(x=>x.id===id);state.azkarCounts.counts[id]=Math.min(item.repeat,(state.azkarCounts.counts[id]||0)+1);save();renderAzkarLibrary(category)});list.querySelectorAll("[data-azkar-reset]").forEach(btn=>btn.onclick=()=>{state.azkarCounts.counts[btn.dataset.azkarReset]=0;save();renderAzkarLibrary(category)})}
function setupRewards(){renderRewards();$("addReward").onclick=()=>{const name=$("rewardNameInput").value.trim(),cost=Number($("rewardCostInput").value);if(!name||!Number.isFinite(cost)||cost<10){toast("اكتب اسم المكافأة وتكلفة 10 XP على الأقل");return}state.customRewards.push({id:Date.now(),title:name,desc:"مكافأة أضفتها بنفسك",cost,icon:"🎁"});$("rewardNameInput").value="";$("rewardCostInput").value="";save();renderRewards()}}
function renderRewards(){if(!$ ("rewardStore"))return;$("rewardBalance").textContent=state.xp+" XP";const items=[...rewardCatalog,...state.customRewards];$("rewardStore").innerHTML=items.map(r=>`<article class="reward-card"><span class="reward-icon">${r.icon||"🎁"}</span><h3>${escapeHtml(r.title)}</h3><p>${escapeHtml(r.desc||"")}</p><b>${r.cost} XP</b><button class="primary-button" data-redeem="${r.id}">استبدال</button></article>`).join("");$("customRewards").innerHTML=state.customRewards.map(r=>`<div class="review-item"><b>${escapeHtml(r.title)} · ${r.cost} XP</b><button data-remove="${r.id}">حذف</button></div>`).join("");document.querySelectorAll("[data-redeem]").forEach(b=>b.onclick=()=>{const r=items.find(x=>String(x.id)===b.dataset.redeem);if(state.xp<r.cost){toast("رصيد XP غير كافٍ بعد");return}state.xp-=r.cost;save();renderStats();renderRewards();toast("تم استبدال النقاط! استمتع بمكافأتك بشكل متوازن ✨")});document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{state.customRewards=state.customRewards.filter(x=>String(x.id)!==b.dataset.remove);save();renderRewards()})}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]))}
async function setupPrayerTimes(){$("loadPrayerTimes").onclick=async()=>{const city=$("prayerCity").value.trim(),country=$("prayerCountry").value.trim();if(!city||!country){toast("اكتب المدينة والدولة");return}const grid=$("prayerTimesGrid");grid.innerHTML='<div class="empty-state">جاري جلب المواقيت…</div>';try{const r=await fetch(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=5`),d=await r.json();if(d.code!==200)throw new Error();const t=d.data.timings;grid.innerHTML=[ ["الفجر",t.Fajr],["الظهر",t.Dhuhr],["العصر",t.Asr],["المغرب",t.Maghrib],["العشاء",t.Isha]].map(([n,v])=>`<div class="prayer-time-card"><b>${n}</b><strong>${v}</strong></div>`).join("")}catch(e){grid.innerHTML='<div class="empty-state">تعذر جلب المواقيت. تحقق من اسم المدينة والاتصال.</div>'}}}
