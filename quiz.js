// Quiz dinámico: carga quiz.json, pagina 4 preguntas por página,
// guarda respuestas en memoria y calcula el resultado final.
(function () {
  "use strict";

  var QUESTIONS_PER_PAGE = 4;
  var THEME_KEY = "flashcards_theme";
  var MODE_KEY = "flashcards_mode";

  // Elementos del DOM
  var statusEl = document.getElementById("quiz-status");
  var listEl = document.getElementById("quiz-list");
  var navEl = document.getElementById("quiz-nav");
  var prevBtn = document.getElementById("quiz-prev-btn");
  var nextBtn = document.getElementById("quiz-next-btn");
  var pageIndicator = document.getElementById("quiz-page-indicator");
  var progressLabel = document.getElementById("quiz-progress-label");
  var resultEl = document.getElementById("quiz-result");
  var resultScore = document.getElementById("quiz-result-score");
  var resultDetail = document.getElementById("quiz-result-detail");
  var reviewEl = document.getElementById("quiz-review");
  var againBtn = document.getElementById("quiz-again-btn");
  var restartBtn = document.getElementById("quiz-restart-btn");
  var modeBtn = document.getElementById("quiz-mode-btn");
  var iconSun = modeBtn.querySelector(".icon-sun");
  var iconMoon = modeBtn.querySelector(".icon-moon");

  // Estado del quiz
  var questions = []; // preguntas normalizadas
  var answers = []; // índice de la opción elegida por pregunta (o null)
  var currentPage = 0;
  var finished = false;

  /**
   * Quita el prefijo de letra ("A. ", "B) ", "Β. ", etc.) de una opción.
   * Se usa [\p{L}] para aceptar letras griegas u otras que aparecen por error.
   */
  function stripOptionLabel(texto) {
    return String(texto)
      .replace(/^\s*[\p{L}]\s*[.)\-:]\s*/u, "")
      .trim();
  }

  /** Devuelve la letra inicial de la opción, en mayúsculas. */
  function optionLetter(texto) {
    var match = String(texto).match(/^\s*([\p{L}])\s*[.)\-:]/u);
    return match ? match[1].toUpperCase() : "";
  }

  /**
   * Convierte un objeto del JSON en una pregunta con opciones ordenadas.
   * Devuelve null si la pregunta no es válida.
   */
  function normalizeQuestion(item) {
    if (!item || typeof item !== "object") return null;

    var pregunta = String(item.pregunta || item.question || item.front || "").trim();
    if (!pregunta) return null;

    var correctaRaw = item.respuesta_correcta || item.correct || item.back;
    if (!correctaRaw) return null;

    var distractores = item.demas_respuestas || item.distractors || item.options || [];
    if (!Array.isArray(distractores)) return null;

    var correcta = String(correctaRaw).trim();

    // Une correcta y distractores y ordena por letra para conservar el orden A-E.
    var opciones = [correcta].concat(distractores.map(String));
    opciones = opciones
      .map(function (texto, pos) {
        return { texto: texto, pos: pos, letra: optionLetter(texto) };
      })
      .sort(function (a, b) {
        if (a.letra && b.letra) return a.letra < b.letra ? -1 : 1;
        return a.pos - b.pos;
      })
      .map(function (o) {
        return stripOptionLabel(o.texto);
      });

    // Índice de la respuesta correcta dentro del arreglo ordenado.
    var correctIndex = opciones.indexOf(stripOptionLabel(correcta));

    return {
      question: pregunta,
      options: opciones,
      correctIndex: correctIndex,
    };
  }

  /** Carga el JSON y arranca el quiz. */
  function cargarQuiz() {
    statusEl.hidden = false;
    statusEl.classList.remove("is-error");
    statusEl.textContent = "Cargando preguntas…";

    fetch("quiz.json", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        var lista = Array.isArray(data)
          ? data
          : Array.isArray(data.questions)
            ? data.questions
            : [];

        questions = lista.map(normalizeQuestion).filter(Boolean);

        if (questions.length === 0) {
          throw new Error("El archivo quiz.json no contiene preguntas válidas.");
        }

        resetQuiz();
      })
      .catch(function (err) {
        statusEl.hidden = false;
        statusEl.classList.add("is-error");
        statusEl.textContent =
          "No se pudieron cargar las preguntas: " + err.message;
        listEl.hidden = true;
        navEl.hidden = true;
        progressLabel.textContent = "Error de carga";
      });
  }

  /** Reinicia el estado para empezar de cero. */
  function resetQuiz() {
    answers = questions.map(function () {
      return null;
    });
    currentPage = 0;
    finished = false;

    resultEl.hidden = true;
    statusEl.hidden = true;
    listEl.hidden = false;
    navEl.hidden = false;
    restartBtn.hidden = false;

    renderPage();
  }

  /** Pinta las preguntas de la página actual. */
  function renderPage() {
    listEl.innerHTML = "";

    var start = currentPage * QUESTIONS_PER_PAGE;
    var pageQuestions = questions.slice(start, start + QUESTIONS_PER_PAGE);

    pageQuestions.forEach(function (q, localIndex) {
      listEl.appendChild(renderQuestion(q, start + localIndex));
    });

    var totalPages = Math.max(1, Math.ceil(questions.length / QUESTIONS_PER_PAGE));
    var answeredCount = answers.filter(function (a) {
      return a !== null;
    }).length;

    progressLabel.textContent =
      answeredCount + " de " + questions.length + " respondidas";
    pageIndicator.textContent =
      "Página " + (currentPage + 1) + " de " + totalPages;

    prevBtn.disabled = currentPage === 0;
    var isLastPage = currentPage >= totalPages - 1;
    nextBtn.textContent = isLastPage ? "Finalizar" : "Siguiente";
    nextBtn.disabled = isLastPage && answeredCount < questions.length;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Construye la tarjeta DOM de una pregunta. */
  function renderQuestion(q, questionIndex) {
    var card = document.createElement("article");
    card.className = "question-card";

    var head = document.createElement("div");
    head.className = "question-head";

    var badge = document.createElement("span");
    badge.className = "question-index";
    badge.textContent = questionIndex + 1;

    var text = document.createElement("p");
    text.className = "question-text";
    text.textContent = q.question;

    head.append(badge, text);

    var fieldset = document.createElement("fieldset");
    fieldset.className = "option-list";

    var legend = document.createElement("legend");
    legend.className = "visually-hidden";
    legend.textContent = "Opciones para la pregunta " + (questionIndex + 1);
    fieldset.appendChild(legend);

    // Agrupa los radios por pregunta para que solo se pueda elegir una opción.
    var groupName = "q-" + questionIndex;

    q.options.forEach(function (optionText, optionIndex) {
      var label = document.createElement("label");
      label.className = "option";

      var input = document.createElement("input");
      input.type = "radio";
      input.name = groupName;
      input.value = String(optionIndex);
      input.checked = answers[questionIndex] === optionIndex;

      if (input.checked) label.classList.add("is-selected");

      input.addEventListener("change", function () {
        answers[questionIndex] = optionIndex;
        // Actualiza resaltado visual de la pregunta.
        fieldset.querySelectorAll(".option").forEach(function (el) {
          el.classList.toggle(
            "is-selected",
            el.querySelector("input").checked,
          );
        });
        updateNavState();
      });

      var span = document.createElement("span");
      span.textContent = optionText;

      label.append(input, span);
      fieldset.appendChild(label);
    });

    card.append(head, fieldset);
    return card;
  }

  /** Refresca contadores y estado de los botones sin repintar las tarjetas. */
  function updateNavState() {
    var answeredCount = answers.filter(function (a) {
      return a !== null;
    }).length;
    var totalPages = Math.max(1, Math.ceil(questions.length / QUESTIONS_PER_PAGE));
    var isLastPage = currentPage >= totalPages - 1;

    progressLabel.textContent =
      answeredCount + " de " + questions.length + " respondidas";
    nextBtn.disabled = isLastPage && answeredCount < questions.length;
  }

  /** Muestra el resultado final y el repaso pregunta por pregunta. */
  function showResult() {
    finished = true;
    listEl.hidden = true;
    navEl.hidden = true;
    resultEl.hidden = false;

    var correctas = 0;
    reviewEl.innerHTML = "";

    questions.forEach(function (q, index) {
      var chosen = answers[index];
      var isCorrect = chosen === q.correctIndex;
      if (isCorrect) correctas++;

      var li = document.createElement("li");
      li.className = isCorrect ? "is-correct" : "is-wrong";

      var title = document.createElement("strong");
      title.textContent = index + 1 + ". " + q.question;

      var chosenLine = document.createElement("span");
      chosenLine.className =
        "answer-line " + (isCorrect ? "is-correct" : "is-wrong");
      chosenLine.textContent =
        "Tu respuesta: " +
        (chosen === null ? "sin responder" : q.options[chosen]);

      li.append(title, chosenLine);

      // Si falló, muestra también la respuesta correcta.
      if (!isCorrect) {
        var correctLine = document.createElement("span");
        correctLine.className = "answer-line is-correct";
        correctLine.textContent = "Correcta: " + q.options[q.correctIndex];
        li.appendChild(correctLine);
      }

      reviewEl.appendChild(li);
    });

    var porcentaje = Math.round((correctas / questions.length) * 100);
    resultScore.textContent = porcentaje + "%";
    resultDetail.textContent =
      correctas + " de " + questions.length + " respuestas correctas";
    progressLabel.textContent = "Quiz finalizado";

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Navegación
  prevBtn.addEventListener("click", function () {
    if (currentPage > 0) {
      currentPage--;
      renderPage();
    }
  });

  nextBtn.addEventListener("click", function () {
    var totalPages = Math.max(1, Math.ceil(questions.length / QUESTIONS_PER_PAGE));
    if (currentPage < totalPages - 1) {
      currentPage++;
      renderPage();
      return;
    }
    // Última página: solo finaliza si todas están respondidas.
    var unanswered = answers.some(function (a) {
      return a === null;
    });
    if (unanswered) {
      statusEl.hidden = false;
      statusEl.classList.remove("is-error");
      statusEl.textContent = "Responde todas las preguntas para finalizar.";
      return;
    }
    showResult();
  });

  againBtn.addEventListener("click", resetQuiz);
  restartBtn.addEventListener("click", resetQuiz);

  // Cambio de modo claro/oscuro compartido con la página principal.
  function updateModeIcon() {
    var isDark = document.documentElement.getAttribute("data-mode") === "dark";
    iconSun.toggleAttribute("hidden", !isDark);
    iconMoon.toggleAttribute("hidden", isDark);
    var nextLabel = isDark ? "claro" : "oscuro";
    modeBtn.setAttribute("aria-pressed", String(isDark));
    modeBtn.setAttribute("aria-label", "Cambiar a modo " + nextLabel);
    modeBtn.title = "Cambiar a modo " + nextLabel;
  }

  modeBtn.addEventListener("click", function () {
    var isDark = document.documentElement.getAttribute("data-mode") === "dark";
    var next = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-mode", next);
    localStorage.setItem(MODE_KEY, next);
    updateModeIcon();
  });

  updateModeIcon();

  // Carga automática: arranca en cuanto el DOM está listo.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", cargarQuiz);
  } else {
    cargarQuiz();
  }
})();
