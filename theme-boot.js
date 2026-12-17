// Aplica el tema y el modo guardados antes de pintar la página.
// Se carga en <head> (sin defer) para evitar el "flash" de tema incorrecto.
(function () {
  var THEME_KEY = "flashcards_theme";
  var MODE_KEY = "flashcards_mode";
  var THEMES = ["calm", "fire", "tron", "obsidian", "kawaii"];

  var theme = localStorage.getItem(THEME_KEY);
  if (THEMES.indexOf(theme) === -1) theme = "calm";

  var mode = localStorage.getItem(MODE_KEY);
  if (mode !== "light" && mode !== "dark") {
    mode = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  var root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-mode", mode);
})();
