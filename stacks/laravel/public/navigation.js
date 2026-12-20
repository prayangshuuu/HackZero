(() => {
  const root = document.documentElement;

  const drawer = document.querySelector("#app-drawer");
  const toggle = document.querySelector(".drawer-toggle");
  const desktop = window.matchMedia("(min-width: 64rem)");

  if (drawer?.showModal && toggle) {
    root.dataset.drawer = "ready";
    toggle.addEventListener("click", () => {
      drawer.showModal();
      toggle.setAttribute("aria-expanded", "true");
    });
    drawer.addEventListener("close", () => toggle.setAttribute("aria-expanded", "false"));
    drawer.addEventListener("click", (event) => {
      if (event.target === drawer) drawer.close();
    });
    desktop.addEventListener("change", () => {
      if (desktop.matches) drawer.close();
    });
  }

  const account = document.querySelector(".account-menu");

  if (account) {
    document.addEventListener("click", (event) => {
      if (!account.contains(event.target)) account.open = false;
    });
    account.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && account.open) {
        account.open = false;
        account.querySelector("summary").focus();
      }
    });
  }
})();
