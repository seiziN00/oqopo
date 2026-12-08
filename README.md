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

## Estructura del proyecto

```
anqui.html   Estructura y modales
anqui.css    Estilos, temas y variables de color
anqui.js     Lógica de la aplicación
data.json    Banco de preguntas de ejemplo
```

## Uso

La carga de `data.json` usa `fetch`, por lo que no funciona abriendo el archivo con `file://`. Sirve el directorio con cualquier servidor estático:

```bash
# Python
python -m http.server 8000

# Node.js
npx serve .
```

Luego abre `http://localhost:8000` en el navegador.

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
