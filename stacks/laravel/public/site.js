(() => {
  const root = document.documentElement;
  const storageKey = "hackzero-theme";
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference;

  try {
    preference = localStorage.getItem(storageKey);
  } catch {
    // Storage may be disabled.
  }

  const theme = () =>
    preference === "light" || preference === "dark"
      ? preference
      : systemTheme.matches ? "dark" : "light";

  function applyTheme() {
    const current = theme();
    root.dataset.theme = current;
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", current === "dark" ? "#343434" : "#FFF8F3");
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-label", current === "dark" ? "Switch to light theme" : "Switch to dark theme");
      button.hidden = false;
    });
  }

  applyTheme();
  systemTheme.addEventListener("change", applyTheme);

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme();
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        preference = theme() === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(storageKey, preference);
        } catch {
          // The preference still works for the current page.
        }
        applyTheme();
      });
    });
  });
})();
