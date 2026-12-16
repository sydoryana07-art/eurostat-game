
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));
app.get("/host", (_, res) => res.sendFile(__dirname + "/public/index.html"));
app.get("/screen", (_, res) => res.sendFile(__dirname + "/public/index.html"));
app.get("*", (_, res) => res.sendFile(__dirname + "/public/index.html"));

const QUESTIONS = [
  { category:"Вікова структура", q:"Яку частку населення ЄС становлять люди віком 65 років і старше?", answer:22.0, year:"1 січня 2025", fact:"Люди віком 65+ становили 22,0% населення ЄС.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" },
  { category:"Вікова структура", q:"Яку частку населення ЄС становлять діти віком 0–14 років?", answer:14.4, year:"1 січня 2025", fact:"Діти віком 0–14 років становили 14,4% населення ЄС.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" },
  { category:"Вікова структура", q:"Яка частка населення ЄС належить до вікової групи 15–64 роки?", answer:63.6, year:"1 січня 2025", fact:"Вікова група 15–64 роки становила 63,6% населення ЄС.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" },
  { category:"Міграція", q:"Яка частка населення ЄС народилася за межами Європейського Союзу?", answer:10.4, year:"1 січня 2025", fact:"46,7 млн людей, народжених за межами ЄС, становили 10,4% населення Союзу.", source:"Eurostat — EU population diversity by citizenship and country of birth", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth" },
  { category:"Міграція", q:"Яку частку населення ЄС становлять люди, народжені в іншій державі-члені ЄС?", answer:4.0, year:"1 січня 2025", fact:"Близько 18,0 млн жителів ЄС народилися в іншій державі-члені — приблизно 4,0% населення.", source:"Eurostat — EU population diversity by citizenship and country of birth", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth" },
  { category:"Громадянство", q:"Який відсоток населення ЄС становлять громадяни країн, що не входять до ЄС?", answer:6.8, year:"1 січня 2025", fact:"30,6 млн громадян країн поза ЄС становили 6,8% населення Союзу.", source:"Eurostat — EU population diversity by citizenship and country of birth", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth" },
  { category:"Міграція", q:"Яка частка населення Люксембургу народилася за межами країни?", answer:51.5, year:"1 січня 2025", fact:"У Люксембурзі частка людей, народжених за кордоном, становила 51,5% — найвищий показник серед країн ЄС.", source:"Eurostat — EU population diversity by citizenship and country of birth", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth" },
  { category:"Міграція", q:"Яка частка населення Мальти народилася за межами країни?", answer:32.0, year:"1 січня 2025", fact:"На Мальті люди, народжені за кордоном, становили 32,0% населення.", source:"Eurostat — EU population diversity by citizenship and country of birth", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_population_diversity_by_citizenship_and_country_of_birth" },
  { category:"Вікова структура", q:"Яку частку населення Ірландії становлять діти віком 0–14 років?", answer:18.5, year:"2025", fact:"Ірландія мала найвищу частку дітей 0–14 років у ЄС — 18,5%.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" },
  { category:"Вікова структура", q:"Яку частку населення Італії становлять люди віком 65 років і старше?", answer:24.7, year:"2025", fact:"В Італії частка людей віком 65+ становила 24,7% — найвища серед країн ЄС.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" },
  { category:"Демографічні зміни", q:"Якою була частка людей віком 65+ у населенні ЄС десять років тому?", answer:19.1, year:"2015", fact:"У 2015 році люди віком 65+ становили 19,1% населення ЄС; у 2025 році — вже 22,0%.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" },
  { category:"Демографічні зміни", q:"Якою була частка дітей віком 0–14 років у населенні ЄС у 2015 році?", answer:15.3, year:"2015", fact:"У 2015 році діти віком 0–14 років становили 15,3% населення ЄС; у 2025 році — 14,4%.", source:"Eurostat — Population structure and ageing", url:"https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Population_structure_and_ageing" }
];

const rooms = new Map();
function cleanRoom(room) {
  return {
    code: room.code,
    phase: room.phase,
    questionIndex: room.questionIndex,
    question: room.questionIndex >= 0 ? QUESTIONS[room.questionIndex] : null,
    scores: room.scores,
    guesses: room.guesses,
    revealed: room.revealed,
    winner: room.winner,
    lastResult: room.lastResult,
    timer: room.timer,
    totalQuestions: QUESTIONS.length
  };
}
function emitRoom(room) { io.to(room.code).emit("game:state", cleanRoom(room)); }
function makeRoom() {
  let code;
  do { code = String(Math.floor(100000 + Math.random() * 900000)); } while (rooms.has(code));
  const room = {
    code, hostId: null, phase:"lobby", questionIndex:-1,
    scores:{yellow:0, blue:0}, guesses:{yellow:50, blue:50},
    revealed:false, winner:null, lastResult:null,
    timer:{duration:30, endsAt:null, remaining:30, running:false}
  };
  rooms.set(code, room);
  return room;
}
io.on("connection", socket => {
  socket.on("host:create", (_, cb) => {
    const room = makeRoom();
    room.hostId = socket.id;
    socket.data.roomCode = room.code;
    socket.join(room.code);
    cb && cb({ok:true, code:room.code, state:cleanRoom(room)});
  });
  socket.on("host:rejoin", ({code}, cb) => {
    const room = rooms.get(String(code || ""));
    if (!room) return cb && cb({ok:false, error:"Кімнату не знайдено. Створіть нову гру."});
    // Rejoining host is allowed only while the original host socket is still connected.
    if (room.hostId && io.sockets.sockets.has(room.hostId)) return cb && cb({ok:false, error:"У цій кімнаті вже є активний організатор."});
    room.hostId = socket.id; socket.join(room.code);
    cb && cb({ok:true, code:room.code, state:cleanRoom(room)});
  });
  socket.on("screen:join", ({code}, cb) => {
    const room = rooms.get(String(code || "").trim());
    if (!room) return cb && cb({ok:false, error:"Код не знайдено. Перевірте його в організатора."});
    socket.join(room.code);
    cb && cb({ok:true, state:cleanRoom(room)});
  });
  socket.on("host:question", ({index}, cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;
    if (!Number.isInteger(index) || index < 0 || index >= QUESTIONS.length) return;
    room.questionIndex=index; room.phase="playing"; room.revealed=false; room.winner=null; room.lastResult=null;
    room.guesses={yellow:50,blue:50}; room.timer={duration:30,endsAt:null,remaining:30,running:false};
    emitRoom(room); cb && cb({ok:true});
  });
  socket.on("host:bind", ({code}) => {
    const room=rooms.get(String(code||""));
    if (room && room.hostId===socket.id) socket.data.roomCode=room.code;
  });
  socket.on("host:guess", ({team,value}) => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id || !["yellow","blue"].includes(team) || room.revealed) return;
    room.guesses[team]=Math.max(0,Math.min(100,Number(value)||0)); emitRoom(room);
  });
  socket.on("host:timer", ({action,duration}) => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id) return;
    if (action==="start") {
      const d=Math.max(5,Math.min(180,Number(duration)||30));
      room.timer.duration=d; room.timer.remaining=d; room.timer.endsAt=Date.now()+d*1000; room.timer.running=true;
    } else if (action==="pause" && room.timer.running) {
      room.timer.remaining=Math.max(0,Math.ceil((room.timer.endsAt-Date.now())/1000));
      room.timer.running=false; room.timer.endsAt=null;
    } else if (action==="resume" && !room.timer.running && room.timer.remaining>0) {
      room.timer.endsAt=Date.now()+room.timer.remaining*1000; room.timer.running=true;
    } else if (action==="reset") {
      const d=Math.max(5,Math.min(180,Number(duration)||room.timer.duration||30));
      room.timer={duration:d,endsAt:null,remaining:d,running:false};
    }
    emitRoom(room);
  });
  socket.on("host:reveal", () => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id || room.questionIndex<0 || room.revealed) return;
    room.revealed=true; room.phase="revealed";
    room.timer.running=false; room.timer.endsAt=null;
    const answer=QUESTIONS[room.questionIndex].answer;
    const dy=Math.abs(room.guesses.yellow-answer), db=Math.abs(room.guesses.blue-answer);
    if (Math.abs(dy-db)<0.0001) room.winner="draw";
    else room.winner=dy<db?"yellow":"blue";
    if (room.winner==="yellow") room.scores.yellow++;
    if (room.winner==="blue") room.scores.blue++;
    room.lastResult={yellowDistance:dy,blueDistance:db,answer};
    emitRoom(room);
  });
  socket.on("host:score", ({team,delta}) => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id || !["yellow","blue"].includes(team)) return;
    room.scores[team]=Math.max(0,room.scores[team]+Math.max(-5,Math.min(5,Number(delta)||0)));
    emitRoom(room);
  });
  socket.on("host:finish", () => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id) return;
    room.phase="finished"; room.timer.running=false; room.timer.endsAt=null; emitRoom(room);
  });
  socket.on("host:reset", () => {
    const room=rooms.get(socket.data.roomCode);
    if (!room || room.hostId!==socket.id) return;
    room.phase="lobby"; room.questionIndex=-1; room.scores={yellow:0,blue:0};
    room.guesses={yellow:50,blue:50}; room.revealed=false; room.winner=null; room.lastResult=null;
    room.timer={duration:30,endsAt:null,remaining:30,running:false}; emitRoom(room);
  });
  socket.on("disconnect", () => {
    // Keep room state available for screens; rooms are removed after 6 hours by cleanup below.
  });
});
setInterval(() => {
  const now=Date.now();
  for (const room of rooms.values()) {
    if (room.timer.running && room.timer.endsAt) {
      room.timer.remaining=Math.max(0,Math.ceil((room.timer.endsAt-now)/1000));
      if (room.timer.remaining===0) {
        room.timer.running=false; room.timer.endsAt=null;
      }
      emitRoom(room);
    }
  }
}, 1000);
setInterval(() => {
  // Lightweight in-memory cleanup after 6 hours with no connected clients.
  for (const [code, room] of rooms.entries()) {
    const sockets=io.sockets.adapter.rooms.get(code);
    if (!sockets || sockets.size===0) {
      room.emptySince ||= Date.now();
      if (Date.now()-room.emptySince>6*60*60*1000) rooms.delete(code);
    } else room.emptySince=null;
  }
}, 10*60*1000);

server.listen(PORT, () => console.log(`EU Population Quiz running on ${PORT}`));
