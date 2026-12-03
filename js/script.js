// Année automatique dans le pied de page
document.querySelectorAll("[data-annee]").forEach(function (el) {
  el.textContent = new Date().getFullYear();
});

// Gestion du thème sombre / jour (sombre par défaut)
(function () {
  const boutonTheme = document.querySelector("[data-theme-toggle]");
  const racine = document.documentElement;

  function appliquerTheme(theme) {
    if (theme === "light") {
      racine.dataset.theme = "light";
    } else {
      delete racine.dataset.theme;
    }

    if (boutonTheme) {
      const estClair = theme === "light";
      boutonTheme.setAttribute("aria-pressed", String(estClair));
      boutonTheme.textContent = estClair ? "☾ Sombre" : "☀ Jour";
    }
  }

  let themeInitial = "dark";
  try {
    themeInitial = localStorage.getItem("theme") === "light" ? "light" : "dark";
  } catch (e) {
    themeInitial = "dark";
  }

  appliquerTheme(themeInitial);

  if (boutonTheme) {
    boutonTheme.addEventListener("click", function () {
      const nouveauTheme = racine.dataset.theme === "light" ? "dark" : "light";
      try {
        localStorage.setItem("theme", nouveauTheme);
      } catch (e) {
        // Stockage local indisponible
      }
      appliquerTheme(nouveauTheme);
    });
  }
})();
