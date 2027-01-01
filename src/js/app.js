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
