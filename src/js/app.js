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
