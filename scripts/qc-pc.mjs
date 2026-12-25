import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { extname, resolve } from "node:path";

const root = process.cwd();
const wwwDir = resolve(root, "www");
const tmpDir = resolve(root, "_tmp");
const profileDir = resolve(tmpDir, "chrome-pc-profile");
mkdirSync(tmpDir, { recursive: true });
rmSync(profileDir, { recursive: true, force: true });
mkdirSync(profileDir, { recursive: true });

const browserCandidates = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const browser = browserCandidates.find((p) => existsSync(p));
if (!browser) {
  throw new Error("Chrome or Edge executable not found for PC QC");
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".css": "text/css; charset=utf-8",
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  const relPath = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
  const filePath = resolve(wwwDir, relPath);
  if (!filePath.startsWith(wwwDir) || !existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
  res.end(readFileSync(filePath));
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();
const debugPort = 9733 + Math.floor(Math.random() * 300);

const proc = spawn(
  browser,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profileDir}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

async function waitForTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Timed out waiting for headless browser DevTools endpoint");
}

function createCdp(wsUrl) {
  return new Promise((resolveOpen, rejectOpen) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    ws.addEventListener("open", () => {
      resolveOpen({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          ws.close();
        },
      });
    });
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    });
    ws.addEventListener("error", (e) => rejectOpen(e));
  });
}

try {
  const wsUrl = await waitForTarget();
  const cdp = await createCdp(wsUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/index.html` });
  for (let i = 0; i < 40; i++) {
    const ready = await cdp.send("Runtime.evaluate", {
      expression: "document.readyState === 'complete' && !!document.querySelector('#neNav .ne-it')",
      returnByValue: true,
    });
    if (ready.result && ready.result.value) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  await new Promise((r) => setTimeout(r, 400));

  for (const tab of ["notes", "fin", "plan"]) {
    await cdp.send("Runtime.evaluate", {
      expression: `var b=document.querySelector('#neNav [data-go="tab:${tab}"]')||document.querySelector('.tabs .chip[data-tab="${tab}"]');if(b)b.click();`,
    });
    await new Promise((r) => setTimeout(r, 400));
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    const outPath = resolve(tmpDir, `qc-pc-${tab}.png`);
    writeFileSync(outPath, Buffer.from(data, "base64"));
    console.log(outPath);
  }
  cdp.close();
} finally {
  proc.kill();
  server.close();
  setTimeout(() => {
    try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }, 300);
}
