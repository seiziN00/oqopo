const THEME_KEY = "flashcards_theme";
const MODE_KEY = "flashcards_mode";
const rootEl = document.documentElement;
const themeMenuBtn = document.getElementById("theme-menu-btn");
const themeMenu = document.getElementById("theme-menu");
const modeToggleBtn = document.getElementById("mode-toggle-btn");
const iconSun = modeToggleBtn.querySelector(".icon-sun");
const iconMoon = modeToggleBtn.querySelector(".icon-moon");

const THEMES = [
  { id: "calm", label: "Calm", swatch: "#2f5d50" },
  { id: "fire", label: "Fire", swatch: "#d9622b" },
  { id: "tron", label: "Tron", swatch: "#29d3ff" },
  { id: "obsidian", label: "Obsidian", swatch: "#a877f5" },
  { id: "kawaii", label: "Kawaii", swatch: "#e05a94" },
];

const newCardModal = document.getElementById("new-card-modal");
const toggleFormBtn = document.getElementById("toggle-form-btn");
const cancelFormBtn = document.getElementById("cancel-form-btn");
const form = document.getElementById("flashcard-form");
const frontInput = document.getElementById("front-input");
const backInput = document.getElementById("back-input");
const container = document.getElementById("flashcards-container");
const cardCount = document.getElementById("card-count");
const shuffleBtn = document.getElementById("shuffle-btn");

const loadJsonBtn = document.getElementById("load-json-btn");
const loadJsonModal = document.getElementById("load-json-modal");
const loadJsonConfirm = document.getElementById("load-json-confirm");
const loadJsonCancel = document.getElementById("load-json-cancel");
const statusToast = document.getElementById("status-toast");

const modal = document.getElementById("match-modal");
const modalQuestion = document.getElementById("modal-question");
const matchInput = document.getElementById("match-input");
const scoreResult = document.getElementById("score-result");
const btnCloseModal = document.getElementById("btn-close-modal");
const btnMostrarIniciales = document.getElementById("mostrar-iniciales");
const inicialesContainer = document.getElementById("iniciales-container");

let flashcards = JSON.parse(localStorage.getItem("flashcards")) || [];
let currentCardIndex = null;
let isAnimatingInitials = false;

function getInitialTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (THEMES.some((t) => t.id === saved)) return saved;
  return "calm";
}

function getInitialMode() {
  const saved = localStorage.getItem(MODE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function currentMode() {
  return rootEl.getAttribute("data-mode") === "dark" ? "dark" : "light";
}

function updateModeUI(mode) {
  const isDark = mode === "dark";
  iconSun.toggleAttribute("hidden", !isDark);
  iconMoon.toggleAttribute("hidden", isDark);
  const nextModeLabel = isDark ? "claro" : "oscuro";
  modeToggleBtn.setAttribute("aria-pressed", String(isDark));
  modeToggleBtn.setAttribute("aria-label", `Cambiar a modo ${nextModeLabel}`);
  modeToggleBtn.title = `Cambiar a modo ${nextModeLabel}`;
}

function applyTheme(theme) {
  rootEl.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  themeMenu
    .querySelectorAll(".theme-option")
    .forEach((option) =>
      option.setAttribute(
        "aria-checked",
        String(option.dataset.theme === theme),
      ),
    );
}

function applyMode(mode) {
  rootEl.setAttribute("data-mode", mode);
  localStorage.setItem(MODE_KEY, mode);
  updateModeUI(mode);
}

function toggleMode() {
  applyMode(currentMode() === "dark" ? "light" : "dark");
}

function buildThemeMenu() {
  THEMES.forEach((theme) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "theme-option";
    option.dataset.theme = theme.id;
    option.setAttribute("role", "menuitemradio");
    option.setAttribute("aria-checked", "false");

    const swatch = document.createElement("span");
    swatch.className = "theme-swatch";
    swatch.style.backgroundColor = theme.swatch;

    const label = document.createElement("span");
    label.textContent = theme.label;

    option.append(swatch, label);
    option.addEventListener("click", () => {
      applyTheme(theme.id);
      closeThemeMenu();
    });
    themeMenu.appendChild(option);
  });
}

function openThemeMenu() {
  themeMenu.hidden = false;
  themeMenuBtn.setAttribute("aria-expanded", "true");
}

function closeThemeMenu() {
  themeMenu.hidden = true;
  themeMenuBtn.setAttribute("aria-expanded", "false");
}

themeMenuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (themeMenu.hidden) openThemeMenu();
  else closeThemeMenu();
});

themeMenu.addEventListener("click", (e) => e.stopPropagation());

modeToggleBtn.addEventListener("click", toggleMode);

document.addEventListener("click", () => {
  if (!themeMenu.hidden) closeThemeMenu();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !themeMenu.hidden) closeThemeMenu();
});

function saveToLocalStorage() {
  localStorage.setItem("flashcards", JSON.stringify(flashcards));
}

function updateCounter() {
  const n = flashcards.length;
  cardCount.textContent = `${n} ${n === 1 ? "tarjeta" : "tarjetas"}`;
}

function toggleForm(forceState) {
  const shouldOpen =
    typeof forceState === "boolean"
      ? forceState
      : !newCardModal.classList.contains("active");
  newCardModal.classList.toggle("active", shouldOpen);
  if (shouldOpen) {
    setTimeout(() => frontInput.focus(), 50);
  }
}

function limpiarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function obtenerPalabras(textoLimpio) {
  if (!textoLimpio) return [];
  return textoLimpio.split(" ").filter(Boolean);
}

function distanciaLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + costo,
      );
    }
  }

  return dp[m][n];
}

function similitudPalabra(a, b) {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;

  const dist = distanciaLevenshtein(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

function calcularPrecision(inputUsuario, fraseCorrecta) {
  const limpioUsuario = limpiarTexto(inputUsuario);
  const limpioCorrecto = limpiarTexto(fraseCorrecta);

  if (!limpioUsuario) return 0;
  if (limpioUsuario === limpioCorrecto) return 100;

  const palabrasUsuario = obtenerPalabras(limpioUsuario);
  const palabrasCorrectas = obtenerPalabras(limpioCorrecto);

  if (palabrasCorrectas.length === 0) return 0;

  const usadas = new Set();
  let puntajeCoincidencia = 0;

  for (const palabraObj of palabrasCorrectas) {
    let mejorSimilitud = 0;
    let mejorIndice = -1;

    palabrasUsuario.forEach((palabraUsr, idx) => {
      if (usadas.has(idx)) return;
      const sim = similitudPalabra(palabraObj, palabraUsr);
      const umbral = palabraObj.length <= 3 ? 0.8 : 0.65;
      if (sim >= umbral && sim > mejorSimilitud) {
        mejorSimilitud = sim;
        mejorIndice = idx;
      }
    });

    if (mejorIndice !== -1) {
      usadas.add(mejorIndice);
      puntajeCoincidencia += mejorSimilitud;
    }
  }

  const cobertura = puntajeCoincidencia / palabrasCorrectas.length;
  const palabrasExtra = Math.max(
    0,
    palabrasUsuario.length - palabrasCorrectas.length,
  );
  const penalizacionExtra =
    palabrasExtra / (palabrasUsuario.length + palabrasCorrectas.length);

  const scoreFinal = Math.max(0, (cobertura - penalizacionExtra * 0.5) * 100);
  return Number(scoreFinal.toFixed(1));
}

async function escribirTexto(texto, elemento, velocidad = 110) {
  if (isAnimatingInitials) return;
  isAnimatingInitials = true;

  const textoNormalizado = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const coincidencias = textoNormalizado.match(/\b[a-zA-Z0-9]/g);

  if (!coincidencias) {
    isAnimatingInitials = false;
    return;
  }

  const iniciales = coincidencias.join("").toUpperCase();
  elemento.textContent = "";

  for (const letra of iniciales) {
    elemento.textContent += letra;
    await new Promise((r) => setTimeout(r, velocidad));
  }

  isAnimatingInitials = false;
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getTextSizeClass(texto) {
  const len = texto.trim().length;
  if (len > 220) return "is-tiny";
  if (len > 140) return "is-small";
  if (len > 80) return "is-compact";
  return "";
}

function createCardContent(texto) {
  const el = document.createElement("div");
  el.className = "card-content";
  const sizeClass = getTextSizeClass(texto);
  if (sizeClass) el.classList.add(sizeClass);
  const span = document.createElement("span");
  span.textContent = texto;
  el.appendChild(span);
  return el;
}

function renderCards() {
  container.innerHTML = "";
  updateCounter();

  if (flashcards.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent =
      "No hay nada aquí. Carga las 100 preguntas desde el botón de arriba.";
    container.appendChild(empty);
    return;
  }

  flashcards.forEach((card, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = "flashcard-wrapper";

    const flashcard = document.createElement("div");
    flashcard.className = "flashcard";

    const frontFace = document.createElement("div");
    frontFace.className = "card-face card-front";

    const frontTop = document.createElement("div");
    frontTop.className = "card-top";
    frontTop.textContent = "Anverso";

    const frontText = createCardContent(card.front);

    const frontFooter = document.createElement("div");
    frontFooter.className = "card-footer";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-text-danger";
    deleteBtn.textContent = "Eliminar";
    let confirmTimer = null;
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (deleteBtn.dataset.confirming === "true") {
        if (confirmTimer) clearTimeout(confirmTimer);
        deleteBtn.dataset.confirming = "false";
        deleteCard(index);
        return;
      }
      deleteBtn.dataset.confirming = "true";
      deleteBtn.textContent = "¿Estás seguro?";
      confirmTimer = setTimeout(() => {
        deleteBtn.dataset.confirming = "false";
        deleteBtn.textContent = "Eliminar";
      }, 2000);
    });

    const matchBtn = document.createElement("button");
    matchBtn.type = "button";
    matchBtn.className = "btn-chip";
    matchBtn.textContent = "voltear";
    matchBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      flashcard.classList.toggle("flipped");
    });

    frontFooter.append(deleteBtn, matchBtn);
    frontFace.append(frontTop, frontText, frontFooter);

    const backFace = document.createElement("div");
    backFace.className = "card-face card-back";

    const backTop = document.createElement("div");
    backTop.className = "card-top";
    backTop.textContent = "Reverso";

    const backText = createCardContent(card.back);

    const backFooter = document.createElement("div");
    backFooter.className = "card-footer";

    const backVoltearBtn = document.createElement("button");
    backVoltearBtn.type = "button";
    backVoltearBtn.className = "btn-chip";
    backVoltearBtn.textContent = "voltear";
    backVoltearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      flashcard.classList.toggle("flipped");
    });
    backFooter.append(backVoltearBtn, deleteBtn);
    backFace.append(backTop, backText, backFooter);

    flashcard.append(frontFace, backFace);
    wrapper.appendChild(flashcard);

    wrapper.addEventListener("click", () => {
      abrirModalMatch(index);
    });

    container.appendChild(wrapper);
  });
}

function abrirModalMatch(index) {
  currentCardIndex = index;
  const tarjeta = flashcards[currentCardIndex];

  modalQuestion.textContent = tarjeta.front;
  matchInput.value = "";
  matchInput.style.height = "auto";
  scoreResult.textContent = "0%";
  scoreResult.style.color = "var(--muted)";
  inicialesContainer.textContent = "";

  modal.classList.add("active");
  setTimeout(() => matchInput.focus(), 80);
}

function cerrarModalMatch() {
  modal.classList.remove("active");
  currentCardIndex = null;
}

matchInput.addEventListener("input", () => {
  if (currentCardIndex === null) return;

  matchInput.style.height = "auto";
  matchInput.style.height = `${matchInput.scrollHeight}px`;

  const puntaje = calcularPrecision(
    matchInput.value,
    flashcards[currentCardIndex].back,
  );
  scoreResult.textContent = `${puntaje}%`;

  if (puntaje === 100) {
    scoreResult.style.color = "var(--success)";
  } else if (puntaje >= 70) {
    scoreResult.style.color = "var(--accent)";
  } else {
    scoreResult.style.color = "var(--danger)";
  }
});

btnMostrarIniciales.addEventListener("click", () => {
  if (currentCardIndex === null) return;
  escribirTexto(flashcards[currentCardIndex].back, inicialesContainer);
});

btnCloseModal.addEventListener("click", cerrarModalMatch);

modal.addEventListener("click", (e) => {
  if (e.target === modal) cerrarModalMatch();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("active")) {
    cerrarModalMatch();
  }
  if (e.key === "Escape" && newCardModal.classList.contains("active")) {
    toggleForm(false);
  }
  if (e.key === "Escape" && loadJsonModal.classList.contains("active")) {
    closeLoadJsonModal();
  }
});

newCardModal.addEventListener("click", (e) => {
  if (e.target === newCardModal) toggleForm(false);
});

shuffleBtn.addEventListener("click", () => {
  container.classList.add("shuffling");
  setTimeout(() => {
    flashcards = shuffle(flashcards);
    saveToLocalStorage();
    renderCards();
    container.classList.remove("shuffling");
  }, 600);
});
toggleFormBtn.addEventListener("click", () => toggleForm());
cancelFormBtn.addEventListener("click", () => {
  form.reset();
  toggleForm(false);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const front = frontInput.value.trim();
  const back = backInput.value.trim();
  if (!front || !back) return;

  flashcards.push({ front, back });
  saveToLocalStorage();
  renderCards();
  form.reset();
  toggleForm(false);
  frontInput.focus();
});

function deleteCard(index) {
  flashcards.splice(index, 1);
  saveToLocalStorage();
  renderCards();
}

let toastTimer = null;
function showToast(message, isError = false) {
  statusToast.textContent = message;
  statusToast.classList.toggle("is-error", isError);
  statusToast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    statusToast.hidden = true;
  }, 3500);
}

function normalizarTarjeta(item) {
  if (!item || typeof item !== "object") return null;
  const front = item.front ?? item.question ?? item.pregunta;
  const back = item.back ?? item.answer ?? item.respuesta;
  if (typeof front !== "string" || typeof back !== "string") return null;
  const f = front.trim();
  const b = back.trim();
  if (!f || !b) return null;
  return { front: f, back: b };
}

function normalizarDatos(data) {
  const lista = Array.isArray(data)
    ? data
    : Array.isArray(data?.cards)
      ? data.cards
      : Array.isArray(data?.flashcards)
        ? data.flashcards
        : Array.isArray(data?.questions)
          ? data.questions
          : null;
  if (!lista) return [];
  return lista.map(normalizarTarjeta).filter(Boolean);
}

function openLoadJsonModal() {
  loadJsonModal.classList.add("active");
}

function closeLoadJsonModal() {
  loadJsonModal.classList.remove("active");
}

async function cargarDesdeJson() {
  try {
    const res = await fetch("data.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.json();
    const tarjetas = normalizarDatos(raw);
    if (tarjetas.length === 0) {
      showToast("data.json no contiene tarjetas válidas.", true);
      return;
    }
    flashcards = tarjetas;
    saveToLocalStorage();
    renderCards();
    showToast(`Se cargaron ${tarjetas.length} tarjetas desde data.json.`);
  } catch (err) {
    showToast(`No se pudo cargar data.json: ${err.message}`, true);
  }
}

loadJsonBtn.addEventListener("click", openLoadJsonModal);
loadJsonCancel.addEventListener("click", closeLoadJsonModal);
loadJsonConfirm.addEventListener("click", () => {
  closeLoadJsonModal();
  cargarDesdeJson();
});
loadJsonModal.addEventListener("click", (e) => {
  if (e.target === loadJsonModal) closeLoadJsonModal();
});

buildThemeMenu();
applyTheme(getInitialTheme());
applyMode(getInitialMode());
renderCards();
