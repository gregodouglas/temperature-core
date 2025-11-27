const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const port = process.env.PORT || 4173;

const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".map": "application/json"
};

const server = http.createServer((req, res) => {
  const urlPath = req.url === "/" ? "/examples/browser/playground.html" : req.url;
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(root, safePath);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mime[ext] || "text/plain" });
    res.end(data);
  });
});

server.listen(port, () => {
  console.log(`Serving examples at http://localhost:${port}`);
});
