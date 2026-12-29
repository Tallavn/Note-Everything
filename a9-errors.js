/* A9 errors: phone writes /ghichu/tasker-<channel>-errors/<ms>.json, this shows them.
   drive-photos.html: full list above the Tasker panel. index.html: red badge on the Drive button. */
(() => {
  const firebase = "https://note-everything-65971-default-rtdb.asia-southeast1.firebasedatabase.app";
  const pairKey = "noteeverything_tasker_pair";
  const seenKey = "noteeverything_a9_errors_seen";
  const showAge = 48 * 60 * 60 * 1000;
  const slotLabel = s => s === "5h" ? "Non-swap" : (s || "A9");
  const pad = n => String(n).padStart(2, "0");
  const when = ms => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + " " + pad(d.getDate()) + "/" + pad(d.getMonth() + 1); };
  const seen = () => Number(localStorage.getItem(seenKey)) || 0;

  const panel = document.getElementById("tasker-panel");
  const driveBtn = document.getElementById("dvBtn");
  if (!panel && !driveBtn) return;

  let channel = "";
  let box = null;
  let list = [];

  async function getChannel() {
    const pair = localStorage.getItem(pairKey) || "";
    if (!/^[a-f0-9]{64}$/.test(pair) || !globalThis.crypto?.subtle) return "";
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pair));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  }

  function style() {
    if (document.getElementById("a9-errors-style")) return;
    const css = document.createElement("style");
    css.id = "a9-errors-style";
    css.textContent =
      "#a9-errors{width:calc(100% - 28px);max-width:532px;margin:10px auto;padding:10px 14px;border:2px solid #d93025;border-radius:14px;background:var(--sf,#fff)}" +
      "#a9-errors h2{margin:0 0 6px;font-size:1rem;color:#d93025}" +
      "#a9-errors ol{margin:0;padding:0;list-style:none}" +
      "#a9-errors li{padding:8px 0;border-top:1px solid var(--ln,#ddd)}" +
      "#a9-errors li:first-child{border-top:0}" +
      "#a9-errors .a9e-h{font-weight:600}" +
      "#a9-errors .a9e-d{margin:4px 0;white-space:pre-wrap;word-break:break-word}" +
      "#a9-errors .a9e-m{font-size:.85em;opacity:.75}" +
      "#a9-errors img{display:block;max-width:160px;margin-top:6px;border-radius:8px;cursor:zoom-in}" +
      "#a9-errors img.big{max-width:100%;cursor:zoom-out}" +
      "#a9-errors button{margin-top:8px;background:var(--bg,#fff);border:1px solid var(--ln,#ccc);border-radius:8px;padding:5px 10px}" +
      ".dv-btn .a9e-dot{position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#d93025;color:#fff;font:600 12px/18px sans-serif;text-align:center}";
    document.head.appendChild(css);
  }

  function renderBox(items) {
    if (!panel) return;
    if (!items.length) { if (box) box.hidden = true; return; }
    if (!box) {
      box = document.createElement("section");
      box.id = "a9-errors";
      box.setAttribute("aria-live", "polite");
      panel.before(box);
    }
    box.hidden = false;
    box.replaceChildren();
    const h = document.createElement("h2");
    h.textContent = "A9 báo lỗi (" + items.length + ")";
    const ol = document.createElement("ol");
    for (const e of items) {
      const li = document.createElement("li");
      const head = document.createElement("div");
      head.className = "a9e-h";
      head.textContent = slotLabel(e.slot) + " · " + (e.stage || "Lỗi") + " · " + when(e.at);
      const detail = document.createElement("div");
      detail.className = "a9e-d";
      detail.textContent = e.detail || "";
      const meta = document.createElement("div");
      meta.className = "a9e-m";
      const parts = [];
      if (e.ageMin >= 0) parts.push("sau " + e.ageMin + " phút từ đầu ca");
      if (e.count > 1) parts.push("lỗi thứ " + e.count + " của ca");
      if (e.fg) parts.push("màn hình: " + e.fg);
      if (e.file) parts.push("ảnh gốc trên máy: Tasker/A9Diagnostics/" + e.file);
      meta.textContent = parts.join(" · ");
      li.append(head, detail, meta);
      if (e.img) {
        const img = document.createElement("img");
        img.alt = "Màn hình A9 lúc lỗi";
        img.src = "data:image/jpeg;base64," + e.img;
        img.addEventListener("click", () => img.classList.toggle("big"));
        li.append(img);
      }
      ol.append(li);
    }
    const done = document.createElement("button");
    done.type = "button";
    done.textContent = "Đã xem";
    done.addEventListener("click", () => {
      localStorage.setItem(seenKey, String(Math.max(...items.map(e => e.at))));
      update();
    });
    box.append(h, ol, done);
  }

  function renderBadge(items) {
    window.a9ErrN = items.length;
    document.getElementById("a9Ring")?.classList.toggle("err", items.length > 0);
    if (!driveBtn) return;
    let dot = driveBtn.querySelector(".a9e-dot");
    if (!items.length) { if (dot) dot.remove(); driveBtn.title = "Ảnh ghép trên Google Drive"; return; }
    if (!dot) {
      dot = document.createElement("span");
      dot.className = "a9e-dot";
      dot.setAttribute("aria-hidden", "true");
      driveBtn.append(dot);
    }
    dot.textContent = String(items.length);
    const last = items[0];
    driveBtn.title = "A9 lỗi: " + slotLabel(last.slot) + " · " + last.stage + " · " + when(last.at);
  }

  function update() {
    const cutoff = Math.max(Date.now() - showAge, seen());
    const items = list.filter(e => e.at > cutoff).sort((a, b) => b.at - a.at);
    renderBox(items.slice(0, 5));
    renderBadge(items);
  }

  async function poll() {
    try {
      if (!channel) channel = await getChannel();
      if (!channel) return;
      const res = await fetch(firebase + "/ghichu/tasker-" + channel + "-errors.json", {cache: "no-store", signal: AbortSignal.timeout(10000)});
      if (!res.ok) return;
      const data = await res.json();
      list = data && typeof data === "object"
        ? Object.values(data).filter(e => e && typeof e.at === "number")
        : [];
      window.a9Errs = list;
      update();
    } catch {
      // Next poll retries.
    }
  }

  style();
  void poll();
  setInterval(() => { if (document.visibilityState === "visible") void poll(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void poll(); });
  window.addEventListener("storage", event => { if (event.key === pairKey) { channel = ""; void poll(); } else if (event.key === seenKey) update(); });
})();
