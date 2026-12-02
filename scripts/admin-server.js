import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const PRODUCTS_PATH = path.join(PUBLIC_DIR, "products.json");
const PORT = process.env.PORT || 5173;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function run(cmd, args) {
  return execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8" });
}

async function addProduct(name, price, emoji) {
  const raw = await readFile(PRODUCTS_PATH, "utf8");
  const products = JSON.parse(raw);
  const nextId = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  products.push({ id: nextId, name, price, emoji });

  const { writeFile } = await import("node:fs/promises");
  await writeFile(PRODUCTS_PATH, JSON.stringify(products, null, 2) + "\n");

  run("git", ["add", "public/products.json"]);
  run("git", ["commit", "-m", `Add product via admin: ${name}`]);
  run("git", ["push", "origin", "main"]);
}

async function serveStatic(req, res) {
  const url = req.url === "/" ? "/admin.html" : req.url;
  const filePath = path.join(PUBLIC_DIR, url.split("?")[0]);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}

const server = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/api/add-product") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      try {
        const { name, price, emoji } = JSON.parse(body);
        if (!name || typeof price !== "number" || Number.isNaN(price) || !emoji) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "name, numeric price, and emoji are required" }));
          return;
        }
        await addProduct(name, price, emoji);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  await serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`Admin server running at http://localhost:${PORT}/admin.html`);
});
