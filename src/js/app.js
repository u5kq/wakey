const navButtons = document.querySelectorAll("[data-view]");
const views = document.querySelectorAll(".view");
const sidebar = document.getElementById("sidebar");
const menuButton = document.getElementById("menuButton");

function showView(name) {
  views.forEach((view) => view.classList.toggle("active-view", view.id === name + "View"));
  document.querySelectorAll(".nav-item[data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === name);
  });
  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

menuButton.addEventListener("click", () => {
  const isOpen = sidebar.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
  renderAlarms();
}
function repeatText(days) {
  if (!days.length) return "Once";
  if (days.length === 7) return "Every day";
  if (["月","火","水","木","金"].every(day => days.includes(day)) && days.length === 5) return "Weekdays";
  if (["土","日"].every(day => days.includes(day)) && days.length === 2) return "Weekends";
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
    label.textContent = alarm.label || "Alarm";
    const repeat = document.createElement("span");
    repeat.textContent = repeatText(alarm.days);
    const detail = document.createElement("small");
    const soundNames = {classic:"Classic beep",soft:"Soft morning",digital:"Digital pulse",silent:"Silent"};
    const missionNames = {none:"No mission",math:"Quick math",memory:"Memory",qr:"QR check-in"};
    detail.textContent = (soundNames[alarm.sound] || "Classic beep") + " · Snooze " + (alarm.snooze === "off" ? "Off" : (alarm.snooze || "5") + " min") + " · " + (alarm.vibration === false ? "Vibration off" : "Vibration on") + " · " + (missionNames[alarm.mission] || "No mission");
    info.append(label, repeat, detail);
    const actions = document.createElement("div");
    actions.className = "alarm-actions";
    const toggle = document.createElement("input");
    toggle.type = "checkbox"; toggle.className = "alarm-toggle";
    toggle.checked = alarm.enabled; toggle.setAttribute("aria-label", "Enable " + (alarm.label || "alarm"));
    toggle.addEventListener("change", () => { alarm.enabled = toggle.checked; saveAlarms(); });
    const edit = document.createElement("button");
    edit.className = "small-action"; edit.textContent = "Edit";
    edit.addEventListener("click", () => openAlarmDialog(alarm.id));
    const remove = document.createElement("button");
    remove.className = "small-action danger"; remove.textContent = "Delete";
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
  document.getElementById("alarmLabel").value = alarm?.label || "Wake up";
  dayInputs.forEach(input => input.checked = alarm ? alarm.days.includes(input.value) : false);
  document.getElementById("alarmSound").value = alarm?.sound || "classic";
  document.getElementById("alarmSnooze").value = alarm?.snooze || "5";
  document.getElementById("alarmVibration").checked = alarm?.vibration !== false;
  document.getElementById("alarmMission").value = alarm?.mission || "none";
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
    mission: document.getElementById("alarmMission").value,
    enabled: alarms.find(item => item.id === editingAlarmId)?.enabled ?? true
  };
  if (editingAlarmId) alarms = alarms.map(item => item.id === editingAlarmId ? data : item);
  else alarms.push(data);
  saveAlarms();
  alarmDialog.close();
});
renderAlarms();


// Phase 04 — interactive mission demonstrations.
const missionStage = document.getElementById("missionStage");
let activeMission = null;
let memoryAnswer = "";
let memoryTimer = null;

function startMathMission() {
  activeMission = "math";
  const a = Math.floor(Math.random() * 8) + 3;
  const b = Math.floor(Math.random() * 8) + 2;
  const answer = a + b;
  missionStage.innerHTML = "";
  const eyebrow = document.createElement("p"); eyebrow.className = "eyebrow"; eyebrow.textContent = "MISSION 01 / QUICK MATH";
  const heading = document.createElement("h2"); heading.textContent = "Solve to continue.";
  const question = document.createElement("p"); question.className = "mission-question"; question.textContent = a + " + " + b + " = ?";
  const form = document.createElement("form"); form.className = "mission-answer-form";
  const input = document.createElement("input"); input.className = "text-input"; input.type = "number"; input.inputMode = "numeric"; input.placeholder = "Your answer"; input.setAttribute("aria-label","Answer"); input.required = true;
  const submit = document.createElement("button"); submit.className = "primary-button"; submit.type = "submit"; submit.textContent = "Check answer";
  const feedback = document.createElement("p"); feedback.className = "mission-feedback"; feedback.setAttribute("aria-live","polite");
  form.append(input,submit); form.addEventListener("submit",event=>{event.preventDefault(); if(Number(input.value)===answer){showMissionSuccess("Correct. Mission complete.");}else{feedback.textContent="Not quite. Try again.";input.select();}});
  missionStage.append(eyebrow,heading,question,form,feedback); input.focus();
}
function startMemoryMission() {
  activeMission = "memory";
  window.clearTimeout(memoryTimer);
  memoryAnswer = String(Math.floor(1000 + Math.random()*9000));
  missionStage.innerHTML = "";
  const eyebrow = document.createElement("p"); eyebrow.className = "eyebrow"; eyebrow.textContent = "MISSION 02 / MEMORY SEQUENCE";
  const heading = document.createElement("h2"); heading.textContent = "Remember this sequence.";
  const sequence = document.createElement("div"); sequence.className = "memory-sequence"; sequence.textContent = memoryAnswer;
  const hint = document.createElement("p"); hint.className = "muted"; hint.textContent = "The sequence will hide in a moment.";
  missionStage.append(eyebrow,heading,sequence,hint);
  memoryTimer = window.setTimeout(()=>{
    if(activeMission!=="memory") return;
    sequence.textContent = "••••";
    hint.textContent = "Now enter the four digits in order.";
    const form=document.createElement("form");form.className="mission-answer-form";
    const input=document.createElement("input");input.className="text-input";input.type="text";input.inputMode="numeric";input.pattern="[0-9]{4}";input.maxLength=4;input.placeholder="4 digits";input.setAttribute("aria-label","Four digit sequence");input.required=true;
    const submit=document.createElement("button");submit.className="primary-button";submit.type="submit";submit.textContent="Check sequence";
    const feedback=document.createElement("p");feedback.className="mission-feedback";feedback.setAttribute("aria-live","polite");
    form.append(input,submit);form.addEventListener("submit",event=>{event.preventDefault();if(input.value===memoryAnswer){showMissionSuccess("Great memory. Mission complete.");}else{feedback.textContent="That sequence doesn't match. Try again.";input.select();}});
    missionStage.append(form,feedback);input.focus();
  },3500);
}
function showMissionSuccess(message) {
  activeMission = null;
  window.clearTimeout(memoryTimer);
  missionStage.innerHTML = "";
  const eyebrow=document.createElement("p");eyebrow.className="eyebrow";eyebrow.textContent="MISSION COMPLETE";
  const heading=document.createElement("h2");heading.textContent="✓";
  const copy=document.createElement("p");copy.className="mission-success-copy";copy.textContent=message;
  const again=document.createElement("button");again.className="outline-button";again.textContent="Choose another mission";again.addEventListener("click",()=>{missionStage.innerHTML='<p class="eyebrow">MISSION READY</p><h2>Choose your challenge.</h2><p class="muted">Your demo progress stays on this screen.</p>';});
  missionStage.append(eyebrow,heading,copy,again);
}
document.querySelectorAll("[data-start-mission]").forEach(button=>button.addEventListener("click",()=>{if(button.dataset.startMission==="math")startMathMission();if(button.dataset.startMission==="memory")startMemoryMission();missionStage.scrollIntoView({behavior:"smooth",block:"start"});}));
