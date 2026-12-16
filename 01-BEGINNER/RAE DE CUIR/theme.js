const themeButtons = document.querySelectorAll("[data-theme-toggle]");
const storedTheme = localStorage.getItem("rae-de-cuir-theme");
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButtons.forEach((button) => {
    const dark = theme === "dark";
    button.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
    button.setAttribute("aria-pressed", String(dark));
    button.innerHTML = dark ? "☀ <span>Light</span>" : "◐ <span>Dark</span>";
  });
}

applyTheme(storedTheme === "dark" || storedTheme === "light" ? storedTheme : preferredTheme);
themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("rae-de-cuir-theme", theme);
    applyTheme(theme);
  });
});
