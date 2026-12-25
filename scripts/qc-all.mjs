import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { extname, resolve } from "node:path";

const root = process.cwd();
const wwwDir = resolve(root, "www");
const tmpDir = resolve(root, "_tmp");
const pcProfile = resolve(tmpDir, "chrome-qc-pc");
const mobProfile = resolve(tmpDir, "chrome-qc-mob");

mkdirSync(tmpDir, { recursive: true });
rmSync(pcProfile, { recursive: true, force: true });
rmSync(mobProfile, { recursive: true, force: true });
mkdirSync(pcProfile, { recursive: true });
mkdirSync(mobProfile, { recursive: true });

const browserCandidates = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const browser = browserCandidates.find((p) => existsSync(p));
if (!browser) {
  throw new Error("Chrome or Edge executable not found for QC");
}

function makeSvgImg(bg, emoji) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" rx="28" fill="${bg}"/><text x="50%" y="54%" font-size="120" text-anchor="middle" dominant-baseline="middle">${emoji}</text></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

function buildSeedNotes() {
  const now = Date.now();
  const d = new Date(now);
  const pad = (n) => String(n).padStart(2, "0");
  const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const yestDate = new Date(now - 86400000);
  const yest = `${yestDate.getFullYear()}-${pad(yestDate.getMonth() + 1)}-${pad(yestDate.getDate())}`;

  return [
    {
      id: now - 1000,
      text: "Hansarang Korean",
      note: "Gà ăn ngon, ngoài giòn trong ướt · Mì tương đen siêu dã · Kimbap lắm rau",
      addr: "Vũ Miên, Tây Hồ, HN",
      link: "https://maps.google.com/?q=21.058,105.828",
      score: 5.5,
      cat: "food",
      ic: "ga",
      pin: true,
      img: [
        makeSvgImg("#ea580c", "🍗"),
        makeSvgImg("#1e293b", "🍜"),
        makeSvgImg("#15803d", "🍙"),
      ],
      ts: now - 1000,
      upd: now - 1000,
    },
    {
      id: now - 2000,
      text: "Octofly",
      note: "Ăn ngon, có trà đá miễn phí, không gian ngồi thoáng",
      addr: "170 Ngọc Khánh, Giảng Võ, HN",
      link: "https://maps.google.com/?q=21.028,105.815",
      score: 7.5,
      cat: "food",
      ic: "dao",
      ts: now - 2000,
      upd: now - 2000,
    },
    {
      id: now - 3000,
      text: "Mua áo phông",
      cat: "mem",
      ic: "ao",
      done: false,
      ts: now - 3000,
      upd: now - 3000,
    },
    {
      id: now - 4000,
      text: "Thiết kế lại bao bì dòng sản phẩm mới",
      note: "Ưu tiên bố cục thoáng kiểu editorial, chữ sans hiện đại, giữ tối đa 1 điểm nhấn rõ nét",
      cat: "idea",
      ic: "den",
      pin: true,
      ts: now - 4000,
      upd: now - 4000,
    },
    {
      id: now - 5000,
      text: "Kiểm tra lại font tiếng Việt bản in hộp",
      cat: "todo",
      ic: "ds",
      due: today,
      ts: now - 5000,
      upd: now - 5000,
    },
    { id: 1, fin: 1, k: "open", amt: 5000000, ts: 1, upd: 1 },
    { id: now - 6000, fin: 1, k: "tx", t: "out", amt: 65000, desc: "Cơm trưa văn phòng", cat: "Ăn uống", day: today, ts: now - 6000, upd: now - 6000 },
    { id: now - 7000, fin: 1, k: "tx", t: "out", amt: 180000, desc: "Đổ xăng xe máy", cat: "Di chuyển", day: today, ts: now - 7000, upd: now - 7000 },
    { id: now - 8000, fin: 1, k: "tx", t: "in", amt: 2000000, desc: "Thanh toán thiết kế tem nhãn", cat: "Thu nhập", day: yest, ts: now - 8000, upd: now - 8000 },
    { id: now - 9000, fin: 1, k: "tx", t: "out", amt: 150000, desc: "Cà phê làm việc", cat: "Ăn uống", day: yest, ts: now - 9000, upd: now - 9000 },
    { id: now - 10000, fin: 1, k: "debt", dir: "owed", amt: 500000, paid: 0, desc: "Minh ứng tiền in mẫu", day: yest, ts: now - 10000, upd: now - 10000 },
    {
      id: now - 11000,
      fin: 1,
      k: "plan",
      name: "App NoteEverything Android & Web",
      date: today,
      budget: 0,
      note: "Đóng gói APK Capacitor và hoàn thiện giao diện Web PC Studio",
      items: [
        { t: "Đóng gói APK Capacitor", a: 0, txs: [], note: "" },
        { t: "Giao diện mobile Phương án C", a: 0, txs: [], note: "" },
      ],
      acts: [
        { id: now - 11100, t: "Nâng cấp Web PC Studio", day: today, tm: "10:00", done: true, a: 0, note: "" },
        { id: now - 11200, t: "Chạy bộ QC dữ liệu thật", day: today, tm: "11:00", done: false, a: 0, note: "" },
      ],
      ts: now - 11000,
      upd: now - 11000,
    },
    {
      id: now - 12000,
      fin: 1,
      k: "plan",
      name: "Thiết kế bao bì Q1/2027",
      date: yest,
      budget: 12500000,
      note: "Chốt concept lưới và dựng mặt thông tin",
      items: [{ t: "In thử mẫu hộp giấy", a: 1500000, txs: [], note: "" }],
      acts: [{ id: now - 12100, t: "Duyệt file AI mặt trước", day: yest, tm: "15:00", done: false, a: 0, note: "" }],
      ts: now - 12000,
      upd: now - 12000,
    },
  ];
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

async function waitForTarget(debugPort) {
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

async function launchBrowser(profileDir, metrics) {
  const debugPort = 9300 + Math.floor(Math.random() * 500);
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
  const wsUrl = await waitForTarget(debugPort);
  const cdp = await createCdp(wsUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", metrics);
  return { proc, cdp };
}

const seedJson = JSON.stringify(buildSeedNotes());
const failures = [];

async function runCheck(cdp, label, expr) {
  const res = await cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true });
  const val = res.result?.value;
  if (!val || !val.ok) {
    failures.push(`[${label}] ${val?.msg || "Unknown assertion failure"}`);
    console.error("FAIL", label, val);
  } else {
    console.log("PASS", label, val.info || "");
  }
}

try {
  // ===== 1. PC QC (1440x900) =====
  const pc = await launchBrowser(pcProfile, { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  try {
    await pc.cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        if (!localStorage.getItem("ghichu")) {
          localStorage.setItem("ghichu", ${JSON.stringify(seedJson)});
        }
        if (!localStorage.getItem("ghichu_skin")) {
          localStorage.setItem("ghichu_skin", "studio");
        }
      `,
    });

    await pc.cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/index.html` });
    for (let i = 0; i < 40; i++) {
      const ready = await pc.cdp.send("Runtime.evaluate", {
        expression: "document.readyState === 'complete' && document.querySelectorAll('#list .note.swcard').length >= 4",
        returnByValue: true,
      });
      if (ready.result?.value) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    await new Promise((r) => setTimeout(r, 400));

    // Kiem tra tab Ghi chu (Studio)
    await runCheck(pc.cdp, "PC-Notes-Overflow", `(() => {
      const sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      const cnt = document.querySelectorAll('#list .note.swcard').length;
      return { ok: sw <= iw + 1 && cnt >= 4, msg: 'scrollWidth=' + sw + ' innerWidth=' + iw + ' notes=' + cnt, info: 'notes=' + cnt };
    })()`);

    await runCheck(pc.cdp, "PC-Notes-CheckboxOverlap-Studio", `(() => {
      const cards = [...document.querySelectorAll('#list .swrap > .note.swcard:has(.ck)')];
      if (!cards.length) return { ok: false, msg: 'No .note.swcard:has(.ck) rendered' };
      const issues = [];
      for (const card of cards) {
        const ck = card.querySelector('.ck');
        const next = card.querySelector('.nic-g') || card.querySelector('.nmain');
        if (!ck || !next) continue;
        const r1 = ck.getBoundingClientRect();
        const r2 = next.getBoundingClientRect();
        if (r1.right > r2.left - 4) {
          issues.push({ ckRight: Math.round(r1.right), nextLeft: Math.round(r2.left), text: card.innerText.slice(0, 30) });
        }
      }
      return { ok: issues.length === 0, msg: JSON.stringify(issues), info: 'checked=' + cards.length };
    })()`);

    {
      const { data } = await pc.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-pc-notes.png"), Buffer.from(data, "base64"));
    }

    // Click mo Split View (Hansarang Korean)
    await pc.cdp.send("Runtime.evaluate", {
      expression: `var c = document.querySelector('#list .swrap > .note.swcard'); if (c) c.click();`,
    });
    await new Promise((r) => setTimeout(r, 450));
    await runCheck(pc.cdp, "PC-Notes-ScoreBadgeOverlap", `(() => {
      const cards = [...document.querySelectorAll('#list .swrap > .note.swcard:has(.rt)')];
      const issues = [];
      for (const card of cards) {
        const rt = card.querySelector('.rt');
        if (!rt) continue;
        const r1 = rt.getBoundingClientRect();
        for (const el of card.querySelectorAll('.nmain > .txt, .nmain > .hint')) {
          const r2 = el.getBoundingClientRect();
          const overlapX = r2.right > r1.left - 4 && r2.left < r1.right + 4;
          const overlapY = r2.bottom > r1.top - 2 && r2.top < r1.bottom + 2;
          if (overlapX && overlapY) {
            issues.push({ cls: el.className, hintRight: Math.round(r2.right), rtLeft: Math.round(r1.left) });
          }
        }
      }
      const listItems = [...document.querySelectorAll('#list > .swrap, #list > .cgrp')].map(el => {
        const cs = getComputedStyle(el);
        return {
          cls: el.className,
          r: el.getBoundingClientRect(),
          h: cs.height,
          pos: cs.position,
          tr: cs.transform,
          gr: cs.gridRow,
          gc: cs.gridColumn
        };
      });
      for (let i = 0; i < listItems.length; i++) {
        for (let j = i + 1; j < listItems.length; j++) {
          const a = listItems[i].r, b = listItems[j].r;
          const ox = a.right > b.left + 2 && a.left < b.right - 2;
          const oy = a.bottom > b.top + 2 && a.top < b.bottom - 2;
          if (ox && oy) {
            issues.push({
              cardOverlap: [listItems[i].cls, listItems[j].cls],
              a: { t: Math.round(a.top), b: Math.round(a.bottom), h: listItems[i].h, gr: listItems[i].gr, gc: listItems[i].gc, tr: listItems[i].tr },
              b: { t: Math.round(b.top), b: Math.round(b.bottom), h: listItems[j].h, gr: listItems[j].gr, gc: listItems[j].gc, tr: listItems[j].tr }
            });
          }
        }
      }
      return { ok: issues.length === 0, msg: JSON.stringify(issues), info: 'checked=' + cards.length };
    })()`);
    {
      const { data } = await pc.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-pc-notes-detail.png"), Buffer.from(data, "base64"));
    }

    // Tab Chi tieu
    await pc.cdp.send("Runtime.evaluate", {
      expression: `var b = document.querySelector('#neNav [data-go="tab:fin"]'); if (b) b.click();`,
    });
    await new Promise((r) => setTimeout(r, 450));
    await runCheck(pc.cdp, "PC-Fin-Render", `(() => {
      const sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      const tgc = document.querySelectorAll('#finBody .tgc').length;
      return { ok: sw <= iw + 1 && tgc >= 1, msg: 'scrollWidth=' + sw + ' tgc=' + tgc, info: 'tgc=' + tgc };
    })()`);
    {
      const { data } = await pc.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-pc-fin.png"), Buffer.from(data, "base64"));
    }

    // Tab Du an
    await pc.cdp.send("Runtime.evaluate", {
      expression: `var b = document.querySelector('#neNav [data-go="tab:plan"]'); if (b) b.click();`,
    });
    await new Promise((r) => setTimeout(r, 450));
    await runCheck(pc.cdp, "PC-Plan-Render", `(() => {
      const sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      const miniCnt = document.querySelectorAll('#planView .plmini').length;
      const pcCnt = document.querySelectorAll('#planView .pc').length;
      return { ok: sw <= iw + 1 && miniCnt >= 2 && pcCnt >= 1, msg: 'scrollWidth=' + sw + ' mini=' + miniCnt + ' pc=' + pcCnt, info: 'mini=' + miniCnt + ' pc=' + pcCnt };
    })()`);
    {
      const { data } = await pc.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-pc-plan.png"), Buffer.from(data, "base64"));
    }

    // Skin Kinh: kiem tra .ck khong de
    await pc.cdp.send("Runtime.evaluate", {
      expression: `localStorage.setItem("ghichu_skin", "kinh"); var b = document.querySelector('#neNav [data-go="tab:notes"]'); if (b) b.click(); location.reload();`,
    });
    for (let i = 0; i < 40; i++) {
      const ready = await pc.cdp.send("Runtime.evaluate", {
        expression: "document.readyState === 'complete' && document.documentElement.dataset.skin === 'kinh' && document.querySelectorAll('#list .note.swcard').length >= 4",
        returnByValue: true,
      });
      if (ready.result?.value) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    await new Promise((r) => setTimeout(r, 400));
    await runCheck(pc.cdp, "PC-Notes-CheckboxOverlap-Kinh", `(() => {
      const cards = [...document.querySelectorAll('#list .swrap > .note.swcard:has(.ck)')];
      if (!cards.length) return { ok: false, msg: 'No .note.swcard:has(.ck) rendered' };
      const issues = [];
      for (const card of cards) {
        const ck = card.querySelector('.ck');
        const next = card.querySelector('.nic-g') || card.querySelector('.nmain');
        if (!ck || !next) continue;
        const r1 = ck.getBoundingClientRect();
        const r2 = next.getBoundingClientRect();
        if (r1.right > r2.left - 4) {
          issues.push({ ckRight: Math.round(r1.right), nextLeft: Math.round(r2.left) });
        }
      }
      return { ok: issues.length === 0, msg: JSON.stringify(issues), info: 'checked=' + cards.length };
    })()`);
    {
      const { data } = await pc.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-pc-kinh.png"), Buffer.from(data, "base64"));
    }
  } finally {
    pc.cdp.close();
    pc.proc.kill();
  }

  // ===== 2. Mobile QC (390x844) =====
  const mob = await launchBrowser(mobProfile, { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await mob.cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        if (!localStorage.getItem("ghichu")) {
          localStorage.setItem("ghichu", ${JSON.stringify(seedJson)});
        }
        if (!localStorage.getItem("ghichu_skin")) {
          localStorage.setItem("ghichu_skin", "studio");
        }
      `,
    });
    await mob.cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/index.html` });
    for (let i = 0; i < 40; i++) {
      const ready = await mob.cdp.send("Runtime.evaluate", {
        expression: "document.readyState === 'complete' && document.querySelectorAll('#list .note.swcard').length >= 4",
        returnByValue: true,
      });
      if (ready.result?.value) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    await new Promise((r) => setTimeout(r, 400));

    await runCheck(mob.cdp, "Mob-Notes-Overflow", `(() => {
      const sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      const cnt = document.querySelectorAll('#list .note.swcard').length;
      const tabs = document.querySelector('.tabs')?.getBoundingClientRect();
      const hdr = document.querySelector('.hdr')?.getBoundingClientRect();
      const okTabs = tabs && hdr && tabs.top > hdr.bottom && tabs.bottom <= 845;
      return { ok: sw <= iw + 1 && cnt >= 4 && okTabs, msg: 'sw=' + sw + ' iw=' + iw + ' notes=' + cnt + ' tabsTop=' + tabs?.top, info: 'notes=' + cnt };
    })()`);
    {
      const { data } = await mob.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-mob-notes.png"), Buffer.from(data, "base64"));
    }

    await mob.cdp.send("Runtime.evaluate", {
      expression: `var b = document.querySelector('.tabs .chip[data-tab="fin"]'); if (b) b.click();`,
    });
    await new Promise((r) => setTimeout(r, 450));
    await runCheck(mob.cdp, "Mob-Fin-NoSegOverlap", `(() => {
      const sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      const tgc = document.querySelectorAll('#finBody .tgc').length;
      const seg = document.querySelector('#finView .seg')?.getBoundingClientRect();
      const tabs = document.querySelector('.tabs')?.getBoundingClientRect();
      const noOverlap = !seg || !tabs || seg.bottom <= tabs.top;
      return { ok: sw <= iw + 1 && tgc >= 1 && noOverlap, msg: 'sw=' + sw + ' tgc=' + tgc + ' segBot=' + seg?.bottom + ' tabsTop=' + tabs?.top, info: 'tgc=' + tgc };
    })()`);
    {
      const { data } = await mob.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-mob-fin.png"), Buffer.from(data, "base64"));
    }

    await mob.cdp.send("Runtime.evaluate", {
      expression: `var b = document.querySelector('.tabs .chip[data-tab="plan"]'); if (b) b.click();`,
    });
    await new Promise((r) => setTimeout(r, 450));
    await runCheck(mob.cdp, "Mob-Plan-Render", `(() => {
      const sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      const pcCnt = document.querySelectorAll('#planView .pc').length;
      return { ok: sw <= iw + 1 && pcCnt >= 2, msg: 'sw=' + sw + ' pc=' + pcCnt, info: 'projects=' + pcCnt };
    })()`);
    {
      const { data } = await mob.cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(resolve(tmpDir, "qc-mob-plan.png"), Buffer.from(data, "base64"));
    }
  } finally {
    mob.cdp.close();
    mob.proc.kill();
  }
} finally {
  server.close();
  setTimeout(() => {
    try { rmSync(pcProfile, { recursive: true, force: true }); } catch {}
    try { rmSync(mobProfile, { recursive: true, force: true }); } catch {}
  }, 300);
}

if (failures.length) {
  console.error("\nQC FAILED:\n" + failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("\nQC PASSED ALL ASSERTIONS.");
}
