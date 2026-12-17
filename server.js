// Servidor estático mínimo para producción.
// Usa el puerto que inyecta Railway (process.env.PORT) y sirve los archivos
// del proyecto tal cual, respetando /quiz.html (sin reescrituras SPA).
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function send(res, status, body, headers) {
  res.writeHead(status, headers);
  res.end(body);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split("?")[0]);
  let relative = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");

  // URLs limpias: /quiz -> quiz.html, /index -> index.html.
  // Solo si no tiene extensión y no termina en "/".
  if (!path.extname(relative) && !relative.endsWith("/")) {
    const candidate = path.join(ROOT, relative + ".html");
    if (fs.existsSync(candidate)) relative += ".html";
  }

  const filePath = path.join(ROOT, relative);

  // Evita salir del directorio raíz (path traversal).
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== path.join(ROOT, "index.html")) {
    return send(res, 403, "Forbidden", { "Content-Type": "text/plain" });
  }

  fs.stat(filePath, (err, stat) => {
    // Si la ruta no existe, devuelve 404 real (no reescribe a index.html).
    if (err || !stat.isFile()) {
      return send(res, 404, "Not found", { "Content-Type": "text/plain" });
    }

    const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": type,
      "Cache-Control": "public, max-age=0, must-revalidate",
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${PORT}`);
});
