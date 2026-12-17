# Flashcards

Aplicación web estática para estudiar con tarjetas de preguntas y respuestas. Incluye volteo de tarjetas, evaluación de respuestas por precisión y varios temas de color.

## Características

- **Tarjetas interactivas**: muestra la pregunta (anverso) y revela la respuesta (reverso) con el botón «voltear».
- **Modo Match**: al hacer clic sobre una tarjeta se abre un modal donde escribes la respuesta y se calcula la precisión con similitud Levenshtein.
- **Gestión de tarjetas**: crear nuevas tarjetas mediante modal, eliminar con confirmación en línea y mezclar el orden.
- **Importar desde `data.json`**: botón en la barra superior que pide confirmación y carga un banco de preguntas.
- **Persistencia**: las tarjetas se guardan en `localStorage`.
- **Temas**: cinco paletas (Calm, Fire, Tron, Obsidian, Kawaii) con variante clara y oscura, cada una persistida de forma independiente.
- **Diseño responsive**: rejilla adaptable y manejo de textos largos con truncado por scroll y escalado de fuente.
- **Modo Quiz**: página `quiz.html` que carga `quiz.json`, pagina 4 preguntas por pantalla y muestra el resultado final.

## Estructura del proyecto

```
index.html     Estructura y modales de las flashcards
anqui.css      Estilos, temas y variables de color
anqui.js       Lógica de las flashcards
quiz.html      Página del cuestionario
quiz.css       Estilos del cuestionario
quiz.js        Lógica del cuestionario
theme-boot.js  Aplica tema/modo antes del primer pintado
data.json      Banco de preguntas (flashcards)
quiz.json      Banco de preguntas del quiz
server.js      Servidor estático de producción (Node)
Procfile       Arranque en Railway
```

## Uso local

La carga de JSON usa `fetch`, por lo que no funciona abriendo el archivo con `file://`. Usa el servidor incluido:

```bash
npm start          # http://localhost:3000
```

O cualquier servidor estático:

```bash
python -m http.server 8000
npx serve .
```

## Despliegue en Railway

El proyecto no requiere dependencias: `npm start` ejecuta `server.js`, que escucha en `process.env.PORT`, sirve los archivos tal cual (sin reescrituras SPA) y responde 404 en rutas inexistentes.

1. Sube el repositorio a GitHub.
2. Railway → **New Project** → **Deploy from GitHub repo**.
3. Railway detecta Node.js y ejecuta `npm start` (o usa `Procfile`).
4. **Settings → Networking → Generate Domain**.
5. Verifica `/` y `/quiz.html`.

## Formato de `data.json`

El archivo debe ser un array de objetos. Se aceptan estas claves:

```json
[
  { "front": "Pregunta", "back": "Respuesta" },
  { "question": "Pregunta", "answer": "Respuesta" },
  { "pregunta": "Pregunta", "respuesta": "Respuesta" }
]
```

También se acepta un objeto con el array bajo `cards`, `flashcards` o `questions`.
