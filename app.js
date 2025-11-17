// ----------------------
// SALASANAKONE – 10 sääntöä
// Pisteet: 10.00 -> vähenee 0.01 / s (0.1 / 10 s)
// ----------------------

// Elements
const timerEl = document.getElementById("timer");
const startSection = document.getElementById("start-section");
const startBtn = document.getElementById("startBtn");

const passwordSection = document.getElementById("password-section");
const finalSection = document.getElementById("final-section");

const passwordInput = document.getElementById("passwordInput");
const pwSubmit = document.getElementById("pwSubmit");
const pwReset = document.getElementById("pwReset");
const pwMessage = document.getElementById("pwMessage");
const pwDone = document.getElementById("pwDone");
const ruleStatus = document.getElementById("ruleStatus");
const taskList = document.getElementById("taskList");

const pwTimerEl = document.getElementById("pwTimer");
const pwScoreLiveEl = document.getElementById("pwScoreLive");

// Final
const finalBreakdown = document.getElementById("final-breakdown");
const playerNameInput = document.getElementById("playerName");
const saveScoreBtn = document.getElementById("saveScoreBtn");
const saveMsg = document.getElementById("saveMsg");

// ----------------------
// STATE
// ----------------------
const START_SCORE = 10.0;
const DECAY_PER_SEC = 0.01; // = 0.1 / 10 s

let started = false;
let pwElapsed = 0;      // seconds
let pwInterval = null;
let stageIndex = 0;
let finalPasswordValue = ""; // scoreboardia varten

// ----------------------
// HELPERS
// ----------------------
function pad(n){ return n < 10 ? "0"+n : ""+n; }

function setHeaderTime(sec){
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  timerEl.textContent = `Aika: ${pad(m)}:${pad(s)}`;
}

function liveScore(){
  const s = Math.max(0, START_SCORE - pwElapsed * DECAY_PER_SEC);
  return Number(s.toFixed(2));
}

function renderPwInfo(){
  const m = Math.floor(pwElapsed / 60);
  const s = pwElapsed % 60;
  pwTimerEl.textContent = `Aika: ${pad(m)}:${pad(s)}`;
  pwScoreLiveEl.textContent = `Pisteet: ${liveScore().toFixed(2)}`;
  setHeaderTime(pwElapsed);
}

// ----------------------
// RULE CHECKS
// ----------------------
function digitsSum25(pw){
  const sum = (pw.match(/\d/g) || []).map(Number).reduce((a,b)=>a+b,0);
  return sum === 25;
}
function atLeast3Upper(pw){
  const ups = (pw.match(/[A-Z]/g) || []).length;
  return ups >= 3;
}
function hasBangQuestionNotAdjacent(pw){
  const i1 = pw.indexOf("!");
  const i2 = pw.indexOf("?");
  if (i1 === -1 || i2 === -1) return false;
  return Math.abs(i1 - i2) > 1;
}
function hasWordsVaaoIctSeparated(pw){
  const s = pw.toLowerCase();
  const hasBoth = s.includes("vaao") && s.includes("ict");
  if (!hasBoth) return false;
  if (s.includes("vaaoict") || s.includes("ictvaao")) return false;
  return true;
}
function startsAndEndsWithDigit(pw){
  return /^\d.*\d$/.test(pw);
}
function hasScandis(pw){
  const s = pw.toLowerCase();
  return s.includes("ä") && s.includes("ö") && s.includes("å");
}
function hasEmoticons(pw){
  const s = pw.toUpperCase();
  const emos = ["XD", ":D", ":)", ":(", ":O", ":P", ":S", ":3", ":C"];
  let count = 0;
  for (const emo of emos){
    if (s.includes(emo)) count++;
  }
  return count >= 2;
}
function hasSlangWord(pw){
  const s = pw.toUpperCase();
  return s.includes("LOL") || s.includes("OMG") || s.includes("WTF");
}
function hasYear2025(pw){
  return pw.includes("2025");
}

// Kumulatiiviset säännöt järjestyksessä
const RULE_KEYS = [
  "len8",
  "sum25",
  "upper3",
  "punct",
  "vaaoict",
  "numedges",
  "scandis",
  "emotes",
  "slang",
  "year2025",
];

const ruleChecks = {
  len8:    (pw)=> pw.length >= 8,
  sum25:   (pw)=> digitsSum25(pw),
  upper3:  (pw)=> atLeast3Upper(pw),
  punct:   (pw)=> hasBangQuestionNotAdjacent(pw),
  vaaoict: (pw)=> hasWordsVaaoIctSeparated(pw),
  numedges:(pw)=> startsAndEndsWithDigit(pw),
  scandis: (pw)=> hasScandis(pw),
  emotes:  (pw)=> hasEmoticons(pw),
  slang:   (pw)=> hasSlangWord(pw),
  year2025:(pw)=> hasYear2025(pw),
};

// ----------------------
// UI HELPERS
// ----------------------
function updateTaskVisibility(){
  const tasks = taskList.querySelectorAll(".task");
  tasks.forEach((li, idx)=> li.classList.toggle("hidden", idx > stageIndex));
}

function badge(ok){
  return `<span class="badge ${ok ? "ok" : "fail"}">${ok ? "OK" : "EI OK"}</span>`;
}

function updateRuleStatus(){
  const pw = passwordInput.value || "";
  let html = "<strong>Tilan tarkistus (kumulatiivinen):</strong><br/>";
  for (let i=0;i<=stageIndex;i++){
    const ruleKey = RULE_KEYS[i];
    const ok = ruleChecks[ruleKey](pw);
    const text = taskList.querySelector(`[data-rule="${ruleKey}"]`)?.textContent || ruleKey;
    html += `${badge(ok)} ${text}<br/>`;
  }
  ruleStatus.innerHTML = html;
  updateTaskVisibility();
}

// ----------------------
// EVENTS
// ----------------------
passwordInput.addEventListener("input", updateRuleStatus);

// Enter = Valmis
passwordInput.addEventListener("keydown", (e)=>{
  if (e.key === "Enter") {
    e.preventDefault();
    pwSubmit.click();
  }
});

pwReset.addEventListener("click", (e)=>{
  e.preventDefault();
  passwordInput.value = "";
  pwMessage.classList.remove("show");
  pwDone.classList.add("hidden");
  pwMessage.textContent = "";
  stageIndex = 0;
  updateRuleStatus();
});

// Jokainen "Valmis" -painallus tarkistaa kaikki tähän asti aktivoidut säännöt
pwSubmit.addEventListener("click", (e)=>{
  e.preventDefault();
  const pw = passwordInput.value || "";
  pwMessage.classList.remove("show");
  pwDone.classList.add("hidden");
  pwMessage.textContent = "";

  for (let i=0; i<=stageIndex; i++){
    const ruleKey = RULE_KEYS[i];
    if (!ruleChecks[ruleKey](pw)){
      const text = taskList.querySelector(`[data-rule="${ruleKey}"]`)?.textContent.trim() || ruleKey;
      pwMessage.textContent = `Virhe: nykyinen vaatimus ei täyty (${text}).`;
      pwMessage.classList.add("show");
      updateRuleStatus();
      return;
    }
  }

  if (stageIndex < RULE_KEYS.length - 1){
    stageIndex++;
    pwMessage.textContent = "Virhe: lisää vaatimuksia havaittu – jatketaan seuraavaan tehtävään.";
    pwMessage.classList.add("show");
    updateRuleStatus();
  } else {
    // Kaikki säännöt täyttyvät
    pwMessage.classList.remove("show");
    pwDone.classList.remove("hidden");
    updateRuleStatus();
    finalPasswordValue = pw;
    finishPassword();
  }
});

// Start & timers
startBtn.addEventListener("click", startMachine);

function startMachine(){
  resetApp(false);
  started = true;
  startSection.classList.add("hidden");
  passwordSection.classList.remove("hidden");
  startPwTimer();
}

function startPwTimer(){
  if (pwInterval) clearInterval(pwInterval);
  pwElapsed = 0;
  renderPwInfo();
  pwInterval = setInterval(()=>{
    pwElapsed++;
    renderPwInfo();
  }, 1000);
}
function stopPwTimer(){
  if (pwInterval){ clearInterval(pwInterval); pwInterval = null; }
  renderPwInfo();
}

// ----------------------
// FINISH & SCORE
// ----------------------
function finishPassword(){
  stopPwTimer();
  const finalScore = liveScore();

  passwordSection.classList.add("hidden");
  finalSection.classList.remove("hidden");

  finalBreakdown.innerHTML = `
    Lähtöpisteet: <strong>${START_SCORE.toFixed(2)}</strong><br/>
    Aikaa kului: <strong>${Math.floor(pwElapsed/60)}:${pad(pwElapsed%60)}</strong><br/>
    Ajasta johtuva vähennys: <strong>-${(START_SCORE - finalScore).toFixed(2)}</strong><br/><br/>
    <span class="result-total">Lopullinen pistemäärä: <strong>${finalScore.toFixed(2)}</strong></span>
    <div class="final-password">
      Salasanasi:<br/>
      <code>${finalPasswordValue}</code>
    </div>
  `;

  window.__finalScoreValue = finalScore;
}

// ----------------------
// SAVE TO SCOREBOARD
// ----------------------
saveScoreBtn.addEventListener("click", ()=>{
  const nameRaw = (playerNameInput.value || "").trim();

  // Nimimerkki pakollinen
  if (!nameRaw){
    saveMsg.textContent = "Anna nimimerkki ennen tuloksen tallentamista!";
    saveMsg.classList.add("show");
    playerNameInput.focus();
    return;
  }

  const name = nameRaw;
  const scoreVal = Number(window.__finalScoreValue || 0);
  const when = new Date().toISOString();
  const password = finalPasswordValue || "";

  try{
    const key = "messup_scores";
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    list.push({ name, score: Number(scoreVal.toFixed(2)), when, password });
    localStorage.setItem(key, JSON.stringify(list));
    saveMsg.textContent = "Tulos tallennettu! Palataan aloitusnäyttöön.";
    saveMsg.classList.add("show");
    setTimeout(()=> resetApp(true), 600);
  }catch(e){
    saveMsg.textContent = "Tallennus epäonnistui (LocalStorage ei käytettävissä).";
    saveMsg.classList.add("show");
  }
});

// ----------------------
// RESET
// ----------------------
function resetApp(showStart = true){
  stopPwTimer();
  started = false;
  pwElapsed = 0;
  stageIndex = 0;
  finalPasswordValue = "";

  passwordInput.value = "";
  pwMessage.classList.remove("show");
  pwDone.classList.add("hidden");
  pwMessage.textContent = "";
  updateTaskVisibility();
  updateRuleStatus();
  playerNameInput.value = "";
  saveMsg.classList.remove("show");
  saveMsg.textContent = "";
  setHeaderTime(0);

  startSection.classList.toggle("hidden", !showStart);
  passwordSection.classList.add("hidden");
  finalSection.classList.add("hidden");
}

// Initial
resetApp(true);

// (Shake-animaatio varalla, jos joskus halutaan)
document.head.insertAdjacentHTML("beforeend", `
<style>
@keyframes shake {
  10%, 90% { transform: translateX(-1px); }
  20%, 80% { transform: translateX(2px); }
  30%, 50%, 70% { transform: translateX(-4px); }
  40%, 60% { transform: translateX(4px); }
}
</style>
`);
