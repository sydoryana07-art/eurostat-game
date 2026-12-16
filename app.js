
const socket = io();
const $ = id => document.getElementById(id);
const path = location.pathname;
const isHost = path === "/host";
const isScreen = path === "/screen";
let roomCode = null, currentState = null, screenJoined = false;
const questions = [
["Вікова структура","Яку частку населення ЄС становлять люди віком 65 років і старше?",22.0,"1 січня 2025","Люди віком 65+ становили 22,0% населення ЄС.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"],
["Вікова структура","Яку частку населення ЄС становлять діти віком 0–14 років?",14.4,"1 січня 2025","Діти віком 0–14 років становили 14,4% населення ЄС.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"],
["Вікова структура","Яка частка населення ЄС належить до вікової групи 15–64 роки?",63.6,"1 січня 2025","Вікова група 15–64 роки становила 63,6% населення ЄС.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"],
["Міграція","Яка частка населення ЄС народилася за межами Європейського Союзу?",10.4,"1 січня 2025","46,7 млн людей, народжених за межами ЄС, становили 10,4% населення Союзу.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth"],
["Міграція","Яку частку населення ЄС становлять люди, народжені в іншій державі-члені ЄС?",4.0,"1 січня 2025","Близько 18,0 млн жителів ЄС народилися в іншій державі-члені — приблизно 4,0% населення.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth"],
["Громадянство","Який відсоток населення ЄС становлять громадяни країн, що не входять до ЄС?",6.8,"1 січня 2025","30,6 млн громадян країн поза ЄС становили 6,8% населення Союзу.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth"],
["Міграція","Яка частка населення Люксембургу народилася за межами країни?",51.5,"1 січня 2025","У Люксембурзі частка людей, народжених за кордоном, становила 51,5% — найвищий показник серед країн ЄС.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth"],
["Міграція","Яка частка населення Мальти народилася за межами країни?",32.0,"1 січня 2025","На Мальті люди, народжені за кордоном, становили 32,0% населення.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth"],
["Вікова структура","Яку частку населення Ірландії становлять діти віком 0–14 років?",18.5,"2025","Ірландія мала найвищу частку дітей 0–14 років у ЄС — 18,5%.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"],
["Вікова структура","Яку частку населення Італії становлять люди віком 65 років і старше?",24.7,"2025","В Італії частка людей віком 65+ становила 24,7% — найвища серед країн ЄС.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"],
["Демографічні зміни","Якою була частка людей віком 65+ у населенні ЄС десять років тому?",19.1,"2015","У 2015 році люди віком 65+ становили 19,1% населення ЄС; у 2025 році — вже 22,0%.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"],
["Демографічні зміни","Якою була частка дітей віком 0–14 років у населенні ЄС у 2015 році?",15.3,"2015","У 2015 році діти віком 0–14 років становили 15,3% населення ЄС; у 2025 році — 14,4%.","https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing"]
];
function showOnly(id){["home","host","screen"].forEach(x=>$(x).classList.toggle("hidden",x!==id));}
if(path==="/host"){showOnly("host");$("host").classList.remove("hidden");}
else if(path==="/screen"){showOnly("screen");$("screen").classList.remove("hidden");}
else showOnly("home");

function populateQuestionBank(){
  $("question-select").innerHTML=questions.map((q,i)=>`<option value="${i}">${i+1}. [${q[0]}] ${q[1]}</option>`).join("");
  $("question-bank").innerHTML=questions.map((q,i)=>`<div class="bank-item"><b>${i+1}. ${q[0]}</b><br>${q[1]}<br><span class="muted">Відповідь: ${q[2].toFixed(1)}% · ${q[3]}</span></div>`).join("");
}
function updateHost(s){
  currentState=s; $("host-yellow-score").textContent=s.scores.yellow; $("host-blue-score").textContent=s.scores.blue;
  $("question-count").textContent=(s.questionIndex+1)+" / "+questions.length;
  $("reveal").disabled=s.questionIndex<0||s.revealed;
  $("host-question").textContent=s.question?s.question.q:"Ще не обрано запитання.";
  $("yellow-guess").value=s.guesses.yellow; $("blue-guess").value=s.guesses.blue;
  $("yellow-value").textContent=s.guesses.yellow+"%"; $("blue-value").textContent=s.guesses.blue+"%";
  if(s.question){
    const q=s.question;
    $("answer-preview").classList.toggle("hidden",!s.revealed);
    if(s.revealed) $("answer-preview").innerHTML=`<b>Правильна відповідь: ${q.answer.toFixed(1)}%</b><br>${q.fact}<br><a href="${q.url}" target="_blank" rel="noopener">Джерело Eurostat</a><br><br><b>Переможець раунду:</b> ${s.winner==="draw"?"Нічия":s.winner==="yellow"?"Жовті":"Сині"}`;
  }else $("answer-preview").classList.add("hidden");
}
function updateScreen(s){
  currentState=s; $("screen-code").textContent=s.code;
  $("screen-yellow-score").textContent=s.scores.yellow; $("screen-blue-score").textContent=s.scores.blue;
  $("screen-round").textContent=s.phase==="finished"?"ГРУ ЗАВЕРШЕНО":s.questionIndex>=0?`РАУНД ${s.questionIndex+1}`:"ГОТОВІ?";
  $("screen-category").textContent=s.question?s.question.category.toUpperCase():"ОЧІКУЄМО НА ОРГАНІЗАТОРА";
  $("screen-question").textContent=s.question?s.question.q:"Гра скоро розпочнеться!";
  const t=s.timer.running&&s.timer.endsAt?Math.max(0,Math.ceil((s.timer.endsAt-Date.now())/1000)):s.timer.remaining;
  $("screen-timer").textContent=t;
  $("screen-timer").style.color=t<=10?"#ff647c":"#4ed6a0";
  $("screen-yellow-guess").textContent=s.question?s.guesses.yellow+"%":"—";
  $("screen-blue-guess").textContent=s.question?s.guesses.blue+"%":"—";
  $("screen-yellow-bar").style.width=s.question?s.guesses.yellow+"%":"0%";
  $("screen-blue-bar").style.width=s.question?s.guesses.blue+"%":"0%";
  $("screen-answer").textContent=s.revealed&&s.question?`${s.question.answer.toFixed(1).replace(".",",")}%`:"?";
  $("screen-fact").textContent=s.revealed&&s.question?s.question.fact:"Відповідь відкриється після завершення прогнозів.";
  $("screen-winner").classList.toggle("hidden",!s.revealed&&s.phase!=="finished");
  if(s.revealed) $("screen-winner").textContent=s.winner==="draw"?"НІЧИЯ У ЦЬОМУ РАУНДІ":`РАУНД ЗА КОМАНДОЮ «${s.winner==="yellow"?"ЖОВТІ":"СИНІ"}»!`;
  else if(s.phase==="finished") $("screen-winner").textContent=s.scores.yellow===s.scores.blue?"ФІНАЛ: НІЧИЯ!":`ПЕРЕМОГЛА КОМАНДА «${s.scores.yellow>s.scores.blue?"ЖОВТІ":"СИНІ"}»!`;
  else $("screen-winner").textContent="";
  $("screen-source").innerHTML=s.revealed&&s.question?`ДЖЕРЕЛО: <a href="${s.question.url}" target="_blank" rel="noopener">EUROSTAT · ${s.question.year}</a>`:"";
}
socket.on("game:state",s=>{if(isHost)updateHost(s);if(isScreen){$("screen-join").classList.add("hidden");$("game-screen").classList.remove("hidden");updateScreen(s);}});
if(isHost){
  populateQuestionBank();
  $("create-room").onclick=()=>socket.emit("host:create",{},r=>{
    if(!r.ok){$("host-error").textContent=r.error;return;}
    roomCode=r.code; socket.emit("host:bind",{code:roomCode});
    $("room-code").textContent=roomCode;$("host-connect").classList.add("hidden");$("host-controls").classList.remove("hidden");updateHost(r.state);
  });
  $("show-question").onclick=()=>socket.emit("host:question",{index:Number($("question-select").value)});
  ["yellow","blue"].forEach(team=>{
    const el=$(team+"-guess");
    el.oninput=()=>{ $(team+"-value").textContent=el.value+"%";socket.emit("host:guess",{team,value:Number(el.value)}); };
  });
  $("timer-start").onclick=()=>socket.emit("host:timer",{action:"start",duration:Number($("timer-duration").value)});
  $("timer-pause").onclick=()=>socket.emit("host:timer",{action:"pause"});
  $("timer-reset").onclick=()=>socket.emit("host:timer",{action:"reset",duration:Number($("timer-duration").value)});
  $("reveal").onclick=()=>socket.emit("host:reveal");
  $("finish").onclick=()=>socket.emit("host:finish");
  $("reset-game").onclick=()=>{if(confirm("Скинути рахунок і повернути гру на початок?"))socket.emit("host:reset");};
  document.querySelectorAll(".score-buttons button").forEach(b=>b.onclick=()=>socket.emit("host:score",{team:b.dataset.team,delta:Number(b.dataset.delta)}));
  $("copy-screen").onclick=async()=>{const url=location.origin+"/screen";try{await navigator.clipboard.writeText(url);$("copy-screen").textContent="Адресу скопійовано";}catch(e){prompt("Скопіюй адресу екрана:",url);}};
}
if(isScreen){
  const params=new URLSearchParams(location.search);const preset=params.get("room");if(preset)$("join-code").value=preset;
  function join(){const code=$("join-code").value.trim();if(!/^\d{6}$/.test(code)){$("screen-error").textContent="Введи шестизначний код.";return;}
    socket.emit("screen:join",{code},r=>{if(!r.ok){$("screen-error").textContent=r.error;return;}screenJoined=true;$("screen-join").classList.add("hidden");$("game-screen").classList.remove("hidden");updateScreen(r.state);});}
  $("join-room").onclick=join;$("join-code").addEventListener("keydown",e=>{if(e.key==="Enter")join();});
  setInterval(()=>{if(currentState&&currentState.timer.running&&currentState.timer.endsAt){const t=Math.max(0,Math.ceil((currentState.timer.endsAt-Date.now())/1000));$("screen-timer").textContent=t;$("screen-timer").style.color=t<=10?"#ff647c":"#4ed6a0";}},200);
}
