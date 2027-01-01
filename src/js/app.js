const navButtons = document.querySelectorAll("[data-view]");
const views = document.querySelectorAll(".view");
const sidebar = document.getElementById("sidebar");
const menuButton = document.getElementById("menuButton");

function showView(name, updateLocation = true) {
  if (!document.getElementById(name + "View")) return;
  views.forEach((view) => view.classList.toggle("active-view", view.id === name + "View"));
  document.querySelectorAll(".nav-item[data-view]").forEach((button) => {
    const active = button.dataset.view === name;
    button.classList.toggle("active", active);
    if (button.classList.contains("nav-item")) {
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  });
  if (updateLocation && window.location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
  if (name === "analytics") renderAnalytics();
  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

menuButton.addEventListener("click", () => {
  const isOpen = sidebar.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) sidebar.querySelector("button")?.focus();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    sidebar.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.focus();
  }
});

const today = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric", month: "long", day: "numeric", weekday: "long"
});
document.getElementById("todayLabel").textContent = today.format(new Date());


// Live split-flap clock: visual clock only; it does not schedule alarms.
const flipClock = document.getElementById("flipClock");
let previousDigits = "";
function updateFlipClock() {
  if (!flipClock) return;
  const now = new Date();
  const digits = String(now.getHours()).padStart(2, "0") + String(now.getMinutes()).padStart(2, "0");
  [...flipClock.querySelectorAll(".flip-digit")].forEach((digit, index) => {
    const next = digits[index];
    if (digit.textContent !== next) {
      digit.textContent = next;
      if (previousDigits) {
        digit.classList.remove("is-flipping");
        void digit.offsetWidth;
        digit.classList.add("is-flipping");
      }
    }
  });
  previousDigits = digits;
  flipClock.setAttribute("aria-label", "Current time " + digits.slice(0,2) + ":" + digits.slice(2));
}
updateFlipClock();
const clockDelay = 60000 - (Date.now() % 60000);
window.setTimeout(() => {
  updateFlipClock();
  window.setInterval(updateFlipClock, 60000);
}, clockDelay);


// Phase 02 — browser-only alarm management.
const STORAGE_KEY = "wakey.alarms.v1";
const alarmList = document.getElementById("alarmManagerList");
const homeAlarmList = document.getElementById("homeAlarmList");
const alarmDialog = document.getElementById("alarmDialog");
const alarmForm = document.getElementById("alarmForm");
const dayInputs = [...document.querySelectorAll("#dayPicker input")];
let alarms = loadAlarms();
let editingAlarmId = null;

function loadAlarms() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
function saveAlarms() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
    renderAlarms();
    renderHomeAlarms();
    renderMissionAlarmOptions();
  } catch (error) {
    window.alert(currentLanguage === "ja" ? "保存できませんでした。ブラウザの保存設定を確認してください。" : "Could not save. Please check your browser storage settings.");
  }
}
function renderHomeAlarms() {
  if (!homeAlarmList) return;
  homeAlarmList.innerHTML = "";
  const upcoming = [...alarms].sort((a,b) => a.time.localeCompare(b.time)).slice(0,4);
  if (!upcoming.length) {
    const empty = document.createElement("p");
    empty.className = "home-empty";
    empty.textContent = currentLanguage === "ja" ? "アラームはまだありません。アラームを追加してみましょう。" : "No alarms yet. Add an alarm to get started.";
    homeAlarmList.append(empty);
    return;
  }
  upcoming.forEach(alarm => {
    const row = document.createElement("article"); row.className = "alarm-row";
    const symbol = document.createElement("div"); symbol.className = "alarm-symbol"; symbol.textContent = "◷";
    const info = document.createElement("div"); info.className = "alarm-info";
    const time = document.createElement("strong"); time.textContent = alarm.time;
    const label = document.createElement("span"); label.textContent = (alarm.days?.length ? repeatText(alarm.days) : (currentLanguage === "ja" ? "1回のみ" : "Once")) + " · " + (alarm.label || (currentLanguage === "ja" ? "アラーム" : "Alarm"));
    info.append(time,label);
    const state = document.createElement("span"); state.className = "alarm-state" + (alarm.enabled ? " on" : ""); state.textContent = alarm.enabled ? (currentLanguage === "ja" ? "オン" : "ON") : (currentLanguage === "ja" ? "オフ" : "OFF");
    row.append(symbol,info,state); homeAlarmList.append(row);
  });
}
function repeatText(days) {
  if (!days.length) return currentLanguage==="ja"?"1回のみ":"Once";
  if (days.length === 7) return currentLanguage==="ja"?"毎日":"Every day";
  if (["月","火","水","木","金"].every(day => days.includes(day)) && days.length === 5) return currentLanguage==="ja"?"平日":"Weekdays";
  if (["土","日"].every(day => days.includes(day)) && days.length === 2) return currentLanguage==="ja"?"週末":"Weekends";
  return days.join(" · ");
}
function renderAlarms() {
  if (!alarmList) return;
  const sorted = [...alarms].sort((a,b) => a.time.localeCompare(b.time));
  alarmList.innerHTML = "";
  if (!sorted.length) {
    alarmList.innerHTML = '<div class="empty-alarms">No alarms yet.<br>Tap “Add alarm” to create your first one.</div>';
    return;
  }
  sorted.forEach(alarm => {
    const row = document.createElement("article");
    row.className = "managed-alarm";
    const time = document.createElement("strong");
    time.className = "managed-alarm-time";
    time.textContent = alarm.time;
    const info = document.createElement("div");
    info.className = "managed-alarm-info";
    const label = document.createElement("strong");
    label.dataset.userContent = "true";
    label.textContent = alarm.label || (currentLanguage==="ja"?"アラーム":"Alarm");
    const repeat = document.createElement("span");
    repeat.textContent = repeatText(alarm.days);
    const detail = document.createElement("small");
    const soundNames = {classic:"Classic beep",soft:"Soft morning",digital:"Digital pulse",silent:"Silent"};
    const missionNames = {none:"No mission",math:"Quick math",memory:"Memory",qr:"QR check-in"};
    const selectedMissions = Array.isArray(alarm.missionSequence) ? alarm.missionSequence : (alarm.mission && alarm.mission !== "none" ? [alarm.mission] : []);
    const missionSummary = selectedMissions.length ? selectedMissions.map(value => ({math:currentLanguage==="ja"?"計算":"Math",memory:currentLanguage==="ja"?"記憶":"Memory",qr:"QR"}[value] || value)).join(" → ") : (currentLanguage==="ja"?"ミッションなし":"No mission");
    detail.textContent = currentLanguage==="ja" ? ({classic:"クラシックビープ",soft:"ソフトモーニング",digital:"デジタルパルス",silent:"サイレント"}[alarm.sound]||"クラシックビープ")+" ・ スヌーズ "+(alarm.snooze==="off"?"オフ":(alarm.snooze||"5")+"分")+" ・ "+(alarm.vibration===false?"バイブレーションOFF":"バイブレーションON")+" ・ "+missionSummary : (soundNames[alarm.sound] || "Classic beep") + " · Snooze " + (alarm.snooze === "off" ? "Off" : (alarm.snooze || "5") + " min") + " · " + (alarm.vibration === false ? "Vibration off" : "Vibration on") + " · " + missionSummary;
    info.append(label, repeat, detail);
    const actions = document.createElement("div");
    actions.className = "alarm-actions";
    const toggle = document.createElement("input");
    toggle.type = "checkbox"; toggle.className = "alarm-toggle";
    toggle.checked = alarm.enabled; toggle.setAttribute("role", "switch"); toggle.setAttribute("aria-label", (currentLanguage === "ja" ? "アラームを有効にする：" : "Enable alarm: ") + (alarm.label || "alarm"));
    toggle.addEventListener("change", () => { alarm.enabled = toggle.checked; saveAlarms(); });
    const edit = document.createElement("button");
    edit.className = "small-action"; edit.textContent = currentLanguage === "ja" ? "編集" : "Edit"; edit.setAttribute("aria-label", (currentLanguage === "ja" ? "編集：" : "Edit: ") + (alarm.label || alarm.time));
    edit.addEventListener("click", () => openAlarmDialog(alarm.id));
    const remove = document.createElement("button");
    remove.className = "small-action danger"; remove.textContent = currentLanguage === "ja" ? "削除" : "Delete"; remove.setAttribute("aria-label", (currentLanguage === "ja" ? "削除：" : "Delete: ") + (alarm.label || alarm.time));
    remove.addEventListener("click", () => {
      if (window.confirm("Delete this alarm?")) { alarms = alarms.filter(item => item.id !== alarm.id); saveAlarms(); }
    });
    actions.append(toggle, edit, remove);
    row.append(time, info, actions);
    alarmList.append(row);
  });
}
function openAlarmDialog(id = null) {
  editingAlarmId = id;
  const alarm = alarms.find(item => item.id === id);
  document.getElementById("dialogTitle").textContent = alarm ? "Edit alarm" : "New alarm";
  document.getElementById("alarmTime").value = alarm?.time || "07:00";
  document.getElementById("alarmLabel").value = alarm?.label || (currentLanguage==="ja"?"起床":"Wake up");
  dayInputs.forEach(input => input.checked = alarm ? alarm.days.includes(input.value) : false);
  document.getElementById("alarmSound").value = alarm?.sound || "classic";
  document.getElementById("alarmSnooze").value = alarm?.snooze || "5";
  document.getElementById("alarmVibration").checked = alarm?.vibration !== false;
  const savedSequence = Array.isArray(alarm?.missionSequence) ? alarm.missionSequence : (alarm?.mission && alarm.mission !== "none" ? [alarm.mission] : []);
  document.querySelectorAll("[data-alarm-mission]").forEach(input => { input.checked = savedSequence.includes(input.value); });
  alarmDialog.showModal();
}
document.getElementById("addAlarmButton")?.addEventListener("click", () => openAlarmDialog());
document.getElementById("closeDialog")?.addEventListener("click", () => alarmDialog.close());
document.getElementById("cancelDialog")?.addEventListener("click", () => alarmDialog.close());
alarmForm?.addEventListener("submit", event => {
  event.preventDefault();
  const data = {
    id: editingAlarmId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    time: document.getElementById("alarmTime").value,
    label: document.getElementById("alarmLabel").value.trim() || "Alarm",
    days: dayInputs.filter(input => input.checked).map(input => input.value),
    sound: document.getElementById("alarmSound").value,
    snooze: document.getElementById("alarmSnooze").value,
    vibration: document.getElementById("alarmVibration").checked,
    missionSequence: [...document.querySelectorAll("[data-alarm-mission]:checked")].map(input => input.value),
    mission: [...document.querySelectorAll("[data-alarm-mission]:checked")].map(input => input.value)[0] || "none",
    enabled: alarms.find(item => item.id === editingAlarmId)?.enabled ?? true
  };
  if (editingAlarmId) alarms = alarms.map(item => item.id === editingAlarmId ? data : item);
  else alarms.push(data);
  saveAlarms();
  alarmDialog.close();
});


// Phase 04 — interactive mission demonstrations.
const missionStage = document.getElementById("missionStage");
let activeMission = null;
let memoryAnswer = "";
let memoryTimer = null;

function missionProgressLabel() {
  if (!configuredMissionRun) return null;
  return `STEP ${String(configuredMissionRun.index + 1).padStart(2,"0")} / ${String(configuredMissionRun.sequence.length).padStart(2,"0")}`;
}
function prepareMissionStage() {
  missionStage.classList.remove("is-complete");
  missionStage.classList.add("is-active", "mission-enter");
  window.requestAnimationFrame(() => missionStage.classList.remove("mission-enter"));
  const progress = missionProgressLabel();
  if (progress) {
    const label = document.createElement("p");
    label.className = "mission-progress-label";
    label.textContent = progress;
    missionStage.append(label);
  }
}
function startMathMission() {
  activeMission = "math";
  const a = Math.floor(Math.random() * 8) + 3;
  const b = Math.floor(Math.random() * 8) + 2;
  const answer = a + b;
  missionStage.innerHTML = "";
  const eyebrow = document.createElement("p"); eyebrow.className = "eyebrow"; eyebrow.textContent = "MISSION 01 / QUICK MATH";
  missionStage.append(eyebrow); prepareMissionStage();
  const heading = document.createElement("h2"); heading.textContent = "Solve to continue.";
  const question = document.createElement("p"); question.className = "mission-question"; question.textContent = a + " + " + b + " = ?";
  const form = document.createElement("form"); form.className = "mission-answer-form";
  const input = document.createElement("input"); input.className = "text-input"; input.type = "number"; input.inputMode = "numeric"; input.placeholder = "Your answer"; input.setAttribute("aria-label","Answer"); input.required = true;
  const submit = document.createElement("button"); submit.className = "primary-button"; submit.type = "submit"; submit.textContent = "Check answer";
  const feedback = document.createElement("p"); feedback.className = "mission-feedback"; feedback.setAttribute("aria-live","polite");
  form.append(input,submit); form.addEventListener("submit",event=>{event.preventDefault(); if(Number(input.value)===answer){completeMissionStep("Correct. Mission complete.");}else{feedback.textContent="Not quite. Try again.";input.select();}});
  missionStage.append(heading,question,form,feedback); input.focus();
}
function startMemoryMission() {
  activeMission = "memory";
  window.clearTimeout(memoryTimer);
  memoryAnswer = String(Math.floor(1000 + Math.random()*9000));
  missionStage.innerHTML = "";
  const eyebrow = document.createElement("p"); eyebrow.className = "eyebrow"; eyebrow.textContent = "MISSION 02 / MEMORY SEQUENCE";
  missionStage.append(eyebrow); prepareMissionStage();
  const heading = document.createElement("h2"); heading.textContent = "Remember this sequence.";
  const sequence = document.createElement("div"); sequence.className = "memory-sequence"; sequence.textContent = memoryAnswer;
  const hint = document.createElement("p"); hint.className = "muted"; hint.textContent = "The sequence will hide in a moment.";
  missionStage.append(heading,sequence,hint);
  memoryTimer = window.setTimeout(()=>{
    if(activeMission!=="memory") return;
    sequence.textContent = "••••";
    hint.textContent = "Now enter the four digits in order.";
    const form=document.createElement("form");form.className="mission-answer-form";
    const input=document.createElement("input");input.className="text-input";input.type="text";input.inputMode="numeric";input.pattern="[0-9]{4}";input.maxLength=4;input.placeholder="4 digits";input.setAttribute("aria-label","Four digit sequence");input.required=true;
    const submit=document.createElement("button");submit.className="primary-button";submit.type="submit";submit.textContent="Check sequence";
    const feedback=document.createElement("p");feedback.className="mission-feedback";feedback.setAttribute("aria-live","polite");
    form.append(input,submit);form.addEventListener("submit",event=>{event.preventDefault();if(input.value===memoryAnswer){completeMissionStep("Great memory. Mission complete.");}else{feedback.textContent="That sequence doesn't match. Try again.";input.select();}});
    missionStage.append(form,feedback);input.focus();
  },3500);
}
let configuredMissionRun = null;
const missionAlarmSelect = document.getElementById("missionAlarmSelect");
const runMissionSequenceButton = document.getElementById("runMissionSequence");

function missionSequenceFor(alarm) {
  return Array.isArray(alarm.missionSequence) ? alarm.missionSequence : (alarm.mission && alarm.mission !== "none" ? [alarm.mission] : []);
}
function renderMissionAlarmOptions() {
  if (!missionAlarmSelect) return;
  const previous = missionAlarmSelect.value;
  missionAlarmSelect.innerHTML = "";
  const available = alarms.filter(alarm => missionSequenceFor(alarm).length);
  if (!available.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = currentLanguage === "ja" ? "ミッションを設定したアラームがありません" : "No alarms with missions configured";
    missionAlarmSelect.append(option);
    runMissionSequenceButton.disabled = true;
    return;
  }
  available.forEach(alarm => {
    const option = document.createElement("option");
    option.value = alarm.id;
    option.textContent = (alarm.time || "--:--") + " · " + (alarm.label || "Alarm") + (alarm.enabled ? "" : (currentLanguage === "ja" ? "（OFF）" : " (OFF)"));
    missionAlarmSelect.append(option);
  });
  missionAlarmSelect.value = available.some(alarm => alarm.id === previous) ? previous : available[0].id;
  runMissionSequenceButton.disabled = false;
}
function startConfiguredMissionSequence() {
  const alarm = alarms.find(item => item.id === missionAlarmSelect?.value);
  if (!alarm) return;
  const sequence = missionSequenceFor(alarm).filter(name => name === "math" || name === "memory");
  if (!sequence.length) return;
  configuredMissionRun = { sequence, index: 0 };
  startCurrentSequenceMission();
  missionStage.scrollIntoView({behavior:"smooth",block:"start"});
}
function startCurrentSequenceMission() {
  if (!configuredMissionRun) return;
  const mission = configuredMissionRun.sequence[configuredMissionRun.index];
  if (mission === "math") startMathMission();
  else if (mission === "memory") startMemoryMission();
}
function completeMissionStep(message) {
  if (!configuredMissionRun) {
    showMissionSuccess(message);
    return;
  }
  activeMission = null;
  window.clearTimeout(memoryTimer);
  const completedIndex = configuredMissionRun.index;
  const total = configuredMissionRun.sequence.length;
  const nextButton = document.createElement("button");
  nextButton.className = "primary-button";
  nextButton.textContent = completedIndex + 1 < total
    ? (currentLanguage === "ja" ? "次のミッションへ →" : "Next mission →")
    : (currentLanguage === "ja" ? "シーケンスを完了" : "Complete sequence");
  missionStage.innerHTML = "";
  missionStage.classList.remove("is-active", "mission-enter");
  missionStage.classList.add("is-complete", "mission-enter");
  window.requestAnimationFrame(() => missionStage.classList.remove("mission-enter"));
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = (currentLanguage === "ja" ? "STEP " : "STEP ") + String(completedIndex + 1).padStart(2,"0") + " / " + String(total).padStart(2,"0");
  const heading = document.createElement("h2");
  heading.textContent = "✓";
  const copy = document.createElement("p");
  copy.className = "mission-success-copy";
  copy.textContent = message;
  nextButton.addEventListener("click", () => {
    configuredMissionRun.index += 1;
    if (configuredMissionRun.index < total) {
      startCurrentSequenceMission();
    } else {
      configuredMissionRun = null;
      showMissionSuccess(currentLanguage === "ja" ? "すべてのミッションをクリアしました。" : "All missions complete.");
    }
  });
  missionStage.append(eyebrow,heading,copy,nextButton);
}
runMissionSequenceButton?.addEventListener("click",startConfiguredMissionSequence);
function showMissionSuccess(message) {
  activeMission = null;
  missionStage.classList.remove("is-active", "mission-enter");
  missionStage.classList.add("is-complete", "mission-enter");
  window.requestAnimationFrame(() => missionStage.classList.remove("mission-enter"));
  window.clearTimeout(memoryTimer);
  missionStage.innerHTML = "";
  const eyebrow=document.createElement("p");eyebrow.className="eyebrow";eyebrow.textContent="MISSION COMPLETE";
  const heading=document.createElement("h2");heading.textContent="✓";
  const copy=document.createElement("p");copy.className="mission-success-copy";copy.textContent=message;
  const again=document.createElement("button");again.className="outline-button";again.textContent="Choose another mission";again.addEventListener("click",()=>{missionStage.innerHTML='<p class="eyebrow">MISSION READY</p><h2>Choose your challenge.</h2><p class="muted">Your demo progress stays on this screen.</p>';});
  missionStage.append(eyebrow,heading,copy,again);
}
document.querySelectorAll("[data-start-mission]").forEach(button=>button.addEventListener("click",()=>{configuredMissionRun=null;if(button.dataset.startMission==="math")startMathMission();if(button.dataset.startMission==="memory")startMemoryMission();missionStage.scrollIntoView({behavior:"smooth",block:"start"});}));


// Phase 05 — local wake-up history prototype.
const HISTORY_KEY = "wakey.history.v1";
const calendarDays = document.getElementById("historyCalendarDays");
const monthLabel = document.getElementById("historyMonthLabel");
const historyDetail = document.getElementById("historyDetail");
let historyRecords = loadHistory();
let historyMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedHistoryDate = localDateKey(new Date());

function localDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth()+1).padStart(2,"0");
  const d = String(date.getDate()).padStart(2,"0");
  return y + "-" + m + "-" + d;
}
function loadHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(historyRecords));
  renderHistory();
}
function recordsForDate(key) {
  return historyRecords.filter(record => record.date === key);
}
function dateStatus(key) {
  const records = recordsForDate(key);
  if (records.some(record => record.status === "completed")) return "completed";
  if (records.some(record => record.status === "missed")) return "missed";
  return "";
}
function renderHistory() {
  if (!calendarDays || !monthLabel || !historyDetail) return;
  monthLabel.textContent = new Intl.DateTimeFormat(currentLanguage==="ja"?"ja-JP":"en-US", {month:"long",year:"numeric"}).format(historyMonth);
  calendarDays.innerHTML = "";
  const first = new Date(historyMonth.getFullYear(),historyMonth.getMonth(),1);
  const offset = (first.getDay()+6)%7;
  const count = new Date(historyMonth.getFullYear(),historyMonth.getMonth()+1,0).getDate();
  for(let i=0;i<offset;i++){const blank=document.createElement("span");blank.className="calendar-blank";calendarDays.append(blank);}
  for(let day=1;day<=count;day++){
    const date=new Date(historyMonth.getFullYear(),historyMonth.getMonth(),day);
    const key=localDateKey(date);
    const button=document.createElement("button");
    button.type="button";button.className="calendar-day";button.textContent=String(day);
    const status=dateStatus(key);if(status)button.classList.add("has-"+status);
    if(key===selectedHistoryDate)button.classList.add("selected");
    button.setAttribute("aria-label",key+(status?", "+status:""));
    button.addEventListener("click",()=>{selectedHistoryDate=key;renderHistory();});
    calendarDays.append(button);
  }
  renderHistoryDetail();
}
function renderHistoryDetail() {
  historyDetail.innerHTML = "";
  const date = new Date(selectedHistoryDate+"T12:00:00");
  const heading=document.createElement("h2");
  heading.textContent=new Intl.DateTimeFormat(currentLanguage==="ja"?"ja-JP":"en-US",{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(date);
  const records=recordsForDate(selectedHistoryDate);
  const list=document.createElement("div");list.className="history-record-list";
  if(!records.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="No records for this day yet.";list.append(empty);}
  records.forEach(record=>{
    const item=document.createElement("article");item.className="history-record";
    const mark=document.createElement("span");mark.className="history-record-mark "+record.status;mark.textContent=record.status==="completed"?"✓":"—";
    const info=document.createElement("div");info.className="history-record-info";
    const name=document.createElement("strong");name.textContent=record.status==="completed"?"Wake-up completed":"Not completed";
    const time=document.createElement("span");time.textContent=record.time+" · "+(record.note||"Manual entry");
    info.append(name,time);item.append(mark,info);list.append(item);
  });
  const actions=document.createElement("div");actions.className="history-actions";
  const complete=document.createElement("button");complete.className="primary-button";complete.textContent="＋ Log completed";
  complete.addEventListener("click",()=>addHistoryRecord("completed"));
  const missed=document.createElement("button");missed.className="outline-button";missed.textContent="＋ Log not completed";
  missed.addEventListener("click",()=>addHistoryRecord("missed"));
  actions.append(complete,missed);
  historyDetail.append(heading,list,actions);
}
function addHistoryRecord(status) {
  const now=new Date();
  historyRecords.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),date:selectedHistoryDate,time:selectedHistoryDate===localDateKey(now)?now.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"}):"Manual",status,note:"Manual entry"});
  saveHistory();
}
document.getElementById("historyPrev")?.addEventListener("click",()=>{historyMonth=new Date(historyMonth.getFullYear(),historyMonth.getMonth()-1,1);renderHistory();});
document.getElementById("historyNext")?.addEventListener("click",()=>{historyMonth=new Date(historyMonth.getFullYear(),historyMonth.getMonth()+1,1);renderHistory();});
renderHistory();


// Phase 06 — analytics derived from the existing local history records.
function dateAtOffset(daysAgo) {
  const date = new Date();
  date.setHours(12,0,0,0);
  date.setDate(date.getDate()-daysAgo);
  return date;
}
function recordsBetween(startKey,endKey) {
  return historyRecords.filter(record => record.date >= startKey && record.date <= endKey);
}
function renderAnalytics() {
  const todayDate = new Date();
  const todayKey = localDateKey(todayDate);
  const weekStart = localDateKey(dateAtOffset(6));
  const monthStart = localDateKey(new Date(todayDate.getFullYear(),todayDate.getMonth(),1));
  const weekRecords = recordsBetween(weekStart,todayKey);
  const monthRecords = recordsBetween(monthStart,todayKey);
  const completed = monthRecords.filter(record=>record.status==="completed").length;
  const missed = monthRecords.filter(record=>record.status==="missed").length;
  const total = completed+missed;
  document.getElementById("weeklyCompleted").textContent=String(weekRecords.filter(record=>record.status==="completed").length);
  document.getElementById("monthlyCompleted").textContent=String(completed);
  document.getElementById("successRate").textContent=total?Math.round(completed/total*100)+"%":"—";
  document.getElementById("successCount").textContent=total?(currentLanguage==="ja"?total+"件の記録":total+" recorded wake-ups"):(currentLanguage==="ja"?"記録はまだありません":"No records yet");
  document.getElementById("weeklyRange").textContent=new Intl.DateTimeFormat(currentLanguage==="ja"?"ja-JP":"en-US",{month:"numeric",day:"numeric"}).format(dateAtOffset(6))+" — "+new Intl.DateTimeFormat(currentLanguage==="ja"?"ja-JP":"en-US",{month:"numeric",day:"numeric"}).format(todayDate);
  document.getElementById("monthlyRange").textContent=new Intl.DateTimeFormat(currentLanguage==="ja"?"ja-JP":"en-US",{month:"long",year:"numeric"}).format(todayDate);
  document.getElementById("completedTotal").textContent=String(completed);
  document.getElementById("missedTotal").textContent=String(missed);
  document.getElementById("completedBar").style.width=(total?completed/total*100:0)+"%";
  document.getElementById("missedBar").style.width=(total?missed/total*100:0)+"%";
  const chart=document.getElementById("wakeTrend");
  chart.innerHTML="";
  const timed=[];
  for(let offset=6;offset>=0;offset--){
    const date=dateAtOffset(offset), key=localDateKey(date);
    const record=historyRecords.filter(item=>item.date===key&&item.status==="completed"&&/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(item.time||"")).sort((a,b)=>a.time.localeCompare(b.time))[0];
    if(record){const parts=record.time.split(":").map(Number);timed.push({key,time:parts[0]*60+parts[1],label:record.time});}
  }
  const min=timed.length?Math.min(...timed.map(x=>x.time)):360;
  const max=timed.length?Math.max(...timed.map(x=>x.time)):600;
  for(let offset=6;offset>=0;offset--){
    const date=dateAtOffset(offset),key=localDateKey(date);
    const record=timed.find(item=>item.key===key);
    const column=document.createElement("div");column.className="trend-column";
    const bar=document.createElement("div");bar.className="trend-bar";
    if(record){bar.style.height=(35+(max===min?50:(max-record.time)/(max-min)*55))+"%";bar.title=record.label;bar.setAttribute("aria-label",key+" "+record.label);}
    else{bar.classList.add("trend-empty");bar.style.height="7%";bar.setAttribute("aria-label",key+" no timed record");}
    const time=document.createElement("span");time.className="trend-time";time.textContent=record?record.label:"—";
    const day=document.createElement("span");day.className="trend-day";day.textContent=new Intl.DateTimeFormat(currentLanguage==="ja"?"ja-JP":"en-US",{weekday:"short"}).format(date);
    column.append(time,bar,day);chart.append(column);
  }
}
const analyticsNav=document.querySelectorAll('[data-view="analytics"]');



// Bilingual interface: Japanese and English.
const LANGUAGE_KEY="wakey.language.v1";
const translations={"WORKSPACE":"ワークスペース","Home":"ホーム","Alarms":"アラーム","Missions":"ミッション","History":"履歴","Analytics":"分析","Settings":"設定","A BETTER START, EVERY DAY.":"毎日に、より良い目覚めを。","YOUR MORNING, IN CONTROL":"朝を、自分の手でコントロール","Good morning":"おはようございます","PROTOTYPE":"試作版","CURRENT TIME":"現在時刻","LIVE LOCAL CLOCK":"現在地の時刻","YOUR SCHEDULE":"スケジュール","View all":"すべて見る","Weekdays · Wake up":"平日・起床","Saturday · Slow morning":"土曜日・ゆっくり起床","Sunday · Day off":"日曜日・休日","WAKE-UP MISSION":"起床ミッション","Start with intention.":"意識して一日を始めよう。","Choose a small challenge to begin your day.":"小さなチャレンジで一日を始めましょう。","Explore missions":"ミッションを見る","YOUR INSIGHTS":"あなたのインサイト","Build your rhythm.":"自分のリズムをつくろう。","Your wake-up history and trends will live here.":"起床履歴や傾向をここで確認できます。","View analytics":"分析を見る","Prototype notice":"試作版について","YOUR RECORDS":"あなたの記録","Look back on your mornings.":"毎朝の記録を振り返りましょう。","LOCAL RECORDS":"端末内の記録","Completed":"起床成功","Not completed":"起床未達成","YOUR PATTERNS":"起床パターン","Understand your mornings and build a steady rhythm.":"朝の傾向を把握して、安定したリズムをつくりましょう。","LOCAL INSIGHTS":"端末内の分析","THIS WEEK":"今週","completed wake-ups":"起床成功回数","Last 7 days":"直近7日間","THIS MONTH":"今月","Current month":"今月","SUCCESS RATE":"成功率","of recorded wake-ups":"全記録に対する割合","No records yet":"記録はまだありません","WAKE-UP TREND":"起床時刻の推移","Recorded times":"記録された時刻","RECORD BREAKDOWN":"記録の内訳","Monthly overview":"月間概要","PREFERENCES":"環境設定","Settings.":"設定。","Customize your WAKEY. experience.":"WAKEY.の使い方をカスタマイズします。","LOCAL SETTINGS":"端末内の設定","DISPLAY":"表示","Language":"言語","Choose the language used throughout WAKEY.":"WAKEY.全体で使用する言語を選択します。","APP LANGUAGE":"アプリの表示言語","Your choice is saved on this device and applied to all screens.":"選択した言語はこの端末に保存され、すべての画面に反映されます。","ABOUT LANGUAGE SUPPORT":"言語対応について","Bilingual interface":"日本語・English","WAKEY. supports Japanese and English. Alarm labels you enter yourself are kept as entered.":"WAKEY.は日本語と英語に対応しています。自分で入力したアラーム名は入力した表記のまま保持されます。","Edit":"編集","Delete":"削除","Every day":"毎日","Weekdays":"平日","Weekends":"週末","Once":"1回のみ","Cancel":"キャンセル","Save alarm":"保存","Add alarm":"アラームを追加","New alarm":"新しいアラーム","Edit alarm":"アラームを編集","TIME":"時刻","LABEL":"ラベル","REPEAT":"繰り返し","ALARM SETTINGS":"アラーム設定","WAKE-UP EXPERIENCE":"起床時の動作","ALARM SOUND":"アラーム音","SNOOZE INTERVAL":"スヌーズ間隔","Vibration enabled":"バイブレーションを有効にする","DISMISS MISSION":"解除ミッション","No mission":"ミッションなし","Quick math":"計算チャレンジ","Memory sequence":"記憶チャレンジ","QR check-in (planned)":"QRチェックイン（予定）","Classic beep":"クラシックビープ","Soft morning":"ソフトモーニング","Digital pulse":"デジタルパルス","Silent (visual prototype)":"サイレント（画面上の試作）","5 minutes":"5分","8 minutes":"8分","10 minutes":"10分","15 minutes":"15分","Off":"オフ","DEMO MODE":"デモモード","A little challenge to start your day.":"小さなチャレンジで一日を始めよう。","Solve a short calculation to complete the mission.":"簡単な計算問題を解いてミッションをクリアします。","Start mission":"ミッション開始","Remember the numbers, then enter them in order.":"数字を覚えて、順番どおりに入力します。","QR check-in":"QRチェックイン","Scan a chosen QR code to complete a future mission.":"QRコードを読み取ってクリアするミッション（今後対応予定）。","COMING IN A LATER BUILD":"今後のアップデートで対応","MISSION READY":"ミッション準備完了","Choose your challenge.":"チャレンジを選んでください。","Your demo progress stays on this screen.":"デモの進行状況はこの画面に表示されます。","No records for this day yet.":"この日の記録はありません。","Wake-up completed":"起床成功","Manual entry":"手動入力","＋ Log completed":"＋ 起床成功を記録","＋ Log not completed":"＋ 起床未達成を記録","No alarms yet.":"アラームはまだありません。","Tap “Add alarm” to create your first one.":"「アラームを追加」から作成できます。","Delete this alarm?":"このアラームを削除しますか？","Solve to continue.":"問題を解いて進みましょう。","Your answer":"答えを入力","Check answer":"答え合わせ","Not quite. Try again.":"違います。もう一度試してください。","Remember this sequence.":"この数字を覚えてください。","The sequence will hide in a moment.":"まもなく数字が隠れます。","Now enter the four digits in order.":"4桁の数字を順番どおりに入力してください。","4 digits":"4桁の数字","Check sequence":"確認する","That sequence doesn't match. Try again.":"数字が一致しません。もう一度試してください。","MISSION COMPLETE":"ミッションクリア","Correct. Mission complete.":"正解です。ミッションクリア！","Great memory. Mission complete.":"よく覚えました。ミッションクリア！","Choose another mission":"別のミッションを選ぶ"};
let currentLanguage=localStorage.getItem(LANGUAGE_KEY)||"ja";
if(!["ja","en"].includes(currentLanguage))currentLanguage="ja";
const originalTextNodes=new WeakMap();
function translated(value){
 const trimmed=value.trim();
 if(!trimmed)return value;
 if(currentLanguage==="en")return value;
 return translations[trimmed]===undefined?value:value.replace(trimmed,translations[trimmed]);
}
function translateTree(root=document.body){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(node=>{
   if(node.parentElement?.closest("[data-user-content]"))return;
   if(!originalTextNodes.has(node))originalTextNodes.set(node,node.nodeValue);
   const original=originalTextNodes.get(node);
   node.nodeValue=currentLanguage==="ja"?translated(original):original;
 });
 root.querySelectorAll("[placeholder],[aria-label],[title]").forEach(el=>["placeholder","aria-label","title"].forEach(a=>{
   const key="data-original-"+a;
   if(!el.hasAttribute(key))el.setAttribute(key,el.getAttribute(a)||"");
   const original=el.getAttribute(key);
   el.setAttribute(a,currentLanguage==="ja"?translated(original):original);
 }));
}
function applyLanguage(){
 document.documentElement.lang=currentLanguage;
 document.title=currentLanguage==="ja"?"WAKEY. — 毎日に、より良い目覚めを。":"WAKEY. — Wake up. Take control.";
 const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=document.title;
 translateTree();
 const selector=document.getElementById("languageSelect");if(selector)selector.value=currentLanguage;
 const locale=currentLanguage==="ja"?"ja-JP":"en-US";
 document.getElementById("todayLabel").textContent=new Intl.DateTimeFormat(locale,{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(new Date());
 renderAlarms();renderHistory();renderAnalytics();renderMissionAlarmOptions();
}
document.getElementById("languageSelect")?.addEventListener("change",event=>{currentLanguage=event.target.value;localStorage.setItem(LANGUAGE_KEY,currentLanguage);applyLanguage();});
Object.assign(translations,{
" — These are sample screens and sample alarm times. This website does not schedule alarms or ring in the background.":" — 画面とアラーム時刻はサンプルです。このウェブサイトはアラームの予約やバックグラウンドでの鳴動には対応していません。",
" — Alarm settings are saved in this browser only. This web app does not ring or schedule real alarms.":" — アラーム設定はこのブラウザ内にのみ保存されます。このウェブアプリは実際のアラーム鳴動や予約には対応していません。",
" — Missions are interactive demonstrations only. They do not control a real alarm or prevent an alarm from sounding.":" — ミッションは操作デモです。実際のアラーム制御や鳴動停止には対応していません。",
" — Records are added manually for demonstration and saved only in this browser. The web prototype cannot detect real alarm dismissals or wake-up outcomes.":" — 記録はデモ用に手動で追加され、このブラウザ内にのみ保存されます。実際のアラーム解除や起床結果は自動検出できません。",
" — Analytics are calculated from manually entered records stored in this browser. They are not automatic alarm or sleep measurements.":" — 分析はこのブラウザに手動登録された記録をもとに計算しています。アラームや睡眠の自動計測ではありません。",
"Vibration off":"バイブレーションOFF","Vibration on":"バイブレーションON","Snooze ":"スヌーズ "," min":"分","No records yet":"記録はまだありません","of recorded wake-ups":"全記録に対する割合","Recorded times":"記録された時刻",
"Wake-up completed":"起床成功","Not completed":"起床未達成","MON":"月","TUE":"火","WED":"水","THU":"木","FRI":"金","SAT":"土","SUN":"日","ON":"オン","OFF":"オフ","Previous month":"前の月","Next month":"次の月","Toggle navigation":"ナビゲーションを開閉","Alarms.":"アラーム。","Missions.":"ミッション。","History.":"履歴。","Analytics.":"分析。"
});
const languageObserver=new MutationObserver(records=>{if(currentLanguage==="ja")records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===Node.TEXT_NODE)node.nodeValue=translated(node.nodeValue);else if(node.nodeType===Node.ELEMENT_NODE)translateTree(node);}));});
languageObserver.observe(document.body,{childList:true,subtree:true});
applyLanguage();


// Initialize shared views only after all data and language modules are ready.
const initialView = window.location.hash.slice(1);
showView(document.getElementById(initialView + "View") ? initialView : "home", false);
window.addEventListener("hashchange", () => {
  const requested = window.location.hash.slice(1);
  if (document.getElementById(requested + "View")) showView(requested, false);
});
