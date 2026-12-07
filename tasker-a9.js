(() => {
  const panel = document.getElementById("tasker-panel");
  const wakeUrl = document.querySelector('meta[name="a9-wake-url"]')?.content;
  const form = document.getElementById("tasker-pair");
  const status = document.getElementById("tasker-status");
  const buttons = [...panel.querySelectorAll("[data-tasker-slot]")];
  const usesResultsQueue = document.querySelector('meta[name="a9-command-protocol"]')?.content === "results";
  const storageKey = "noteeverything_tasker_pair";
  const pairPattern = /^[a-f0-9]{64}$/;
  const ttl = 5 * 60 * 1000;
  const replaceDelay = 10000;
  const historyAge = 48 * 60 * 60 * 1000;
  const firebase = "https://note-everything-65971-default-rtdb.asia-southeast1.firebasedatabase.app";
  const encoder = new TextEncoder();
  const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  const messages = {
    queued: "Đã gửi, đang chờ điện thoại nhận.",
    received: "Điện thoại đã nhận lệnh.",
    starting: "Đang mở Klick’r và kiểm tra kết nối.",
    arknights: "Đang chạy Arknights.",
    fgo: "Đang chạy FGO.",
    "sending-photo": "Đang ghép và gửi ảnh.",
    success: "Điện thoại xác nhận đã chạy xong.",
    error: "Điện thoại báo lệnh thất bại.",
    superseded: "Đã được thay bằng lệnh mới.",
    cancelled: "Đã hủy bởi lệnh Dừng A9."
  };
  const activeStates = ["received", "starting", "arknights", "fgo", "sending-photo"];
  const results = document.createElement("ul");
  results.setAttribute("aria-live", "polite");
  status.after(results);
  let pair = localStorage.getItem(storageKey);
  form.hidden = pairPattern.test(pair);

  function updateButtons(sending = false) {
    for (const button of buttons) button.disabled = sending || !pair || !globalThis.crypto?.subtle;
  }

  async function request(url, options = {}) {
    return fetch(url, {...options, cache: "no-store", signal: AbortSignal.timeout(10000)});
  }

  function checkReplacement(lastSentAt, sentAt) {
    const remaining = lastSentAt + replaceDelay - sentAt;
    if (remaining > 0) throw new Error("Chờ " + Math.ceil(remaining / 1000) + " giây để gửi lệnh mới.");
  }

  async function replaceMailbox(channel, payload) {
    const mailbox = firebase + "/ghichu/tasker-" + channel + ".json";
    const current = await request(mailbox, {headers: {"X-Firebase-ETag": "true"}});
    if (!current.ok) throw new Error("Firebase HTTP " + current.status);
    const etag = current.headers.get("ETag");
    if (!etag) throw new Error("Chưa kiểm tra được lệnh đang chờ. Thử lại.");
    const previous = await current.json();
    if (Number.isSafeInteger(previous?.sentAt)) checkReplacement(previous.sentAt, payload.sentAt);
    const stored = await request(mailbox, {
      method: "PUT",
      headers: {"Content-Type": "application/json", "If-Match": etag},
      body: JSON.stringify(payload),
    });
    if (stored.status === 412) throw new Error("Có lệnh khác vừa được gửi. Chờ 10 giây rồi thử lại.");
    if (!stored.ok) throw new Error("Firebase HTTP " + stored.status);
  }

  async function sendWake(payload) {
    const response = await request(wakeUrl, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => null);
      if (result?.code === "pushbullet_pro_required") {
        throw new Error("Đã ghi lệnh, nhưng Pushbullet yêu cầu gói Pro để báo máy nhận.");
      }
      throw new Error("Pushbullet HTTP " + response.status);
    }
  }

  function display(row, label, message) {
    const text = label + " · " + message;
    if (row.textContent !== text) row.textContent = text;
  }

  const tracked = new Set();
  let latestMailboxId = "";
  let liveStatus = null;
  let liveTimer = null;
  let statusPollTimer = null;
  let activeChannel = "";

  const slotLabel = s => s === "stop" ? "Dừng A9" : s === "5h" ? "Non-swap" : (s || "A9");
  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function stopStatusTimers() {
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    if (statusPollTimer) { clearTimeout(statusPollTimer); statusPollTimer = null; }
  }

  function renderLiveStatus() {
    if (!liveStatus || !liveStatus.step) return;
    const now = Date.now();
    const prefix = slotLabel(liveStatus.slot);
    if (liveStatus.state === "running") {
      const updated = Number(liveStatus.updatedAt) || Number(liveStatus.startedAt) || now;
      if (now - updated > 30 * 60 * 1000) {
        status.textContent = prefix + " · " + liveStatus.step + " (quá 30 phút chưa cập nhật)";
        stopStatusTimers();
        return;
      }
      const started = Number(liveStatus.startedAt) || now;
      status.textContent = prefix + " · " + liveStatus.step + " · " + formatDuration(now - started);
      return;
    }
    const finished = Number(liveStatus.finishedAt) || Number(liveStatus.updatedAt) || 0;
    if (finished && now - finished > 12 * 60 * 60 * 1000) return;
    const started = Number(liveStatus.startedAt) || 0;
    const elapsed = started && finished >= started ? " · tổng " + formatDuration(finished - started) : "";
    status.textContent = prefix + " · " + liveStatus.step + elapsed;
  }

  async function pollRunStatus(channel, expectRunningUntil = 0) {
    if (!channel || channel !== activeChannel) return;
    try {
      const res = await request(firebase + "/ghichu/tasker-" + channel + "-status.json");
      if (res.ok && channel === activeChannel) {
        const data = await res.json();
        if (data && typeof data === "object" && data.step) {
          liveStatus = data;
          renderLiveStatus();
        }
      }
    } catch {
      // Retry on next poll while active.
    }
    if (channel !== activeChannel) return;
    const now = Date.now();
    const isRunning = liveStatus?.state === "running"
      && now - (Number(liveStatus.updatedAt) || Number(liveStatus.startedAt) || now) <= 30 * 60 * 1000;
    if (isRunning) {
      if (!liveTimer) liveTimer = setInterval(renderLiveStatus, 1000);
      statusPollTimer = setTimeout(() => void pollRunStatus(channel), 4000);
    } else if (expectRunningUntil > now) {
      statusPollTimer = setTimeout(() => void pollRunStatus(channel, expectRunningUntil), 2500);
    } else {
      stopStatusTimers();
    }
  }

  function startStatusWatch(channel, expectMs = 0) {
    activeChannel = channel;
    stopStatusTimers();
    void pollRunStatus(channel, expectMs ? Date.now() + expectMs : 0);
  }

  async function restoreMailbox(value) {
    const {channel, key} = await credentials(value);
    if (value !== pair || latestMailboxId) return;
    activeChannel = channel;
    void pollRunStatus(channel);
    const command = readHistory(channel).findLast(item => item.protocol === "mailbox");
    if (!command) return;
    latestMailboxId = command.id;
    if (command.state !== "received") {
      status.textContent = messages.queued;
      await followMailbox(channel, key, command);
    }
  }

  async function wakeViaBridge(payload) {
    let url = "", token = "";
    try {
      url = (localStorage.getItem("drivePhotosBridgeUrl") || "").trim();
      token = (localStorage.getItem("drivePhotosBridgeToken") || "").trim();
    } catch {}
    if (!url || !token) throw new Error("Đã ghi lệnh, nhưng chưa có cấu hình Apps Script để báo Telegram.");
    const wakeEndpoint = url + "?" + new URLSearchParams({
      action: "wake",
      token,
      slot: payload.slot,
      id: payload.id,
      _t: String(Date.now())
    });
    const response = await fetch(wakeEndpoint, {
      credentials: "omit",
      redirect: "follow",
      signal: AbortSignal.timeout(10000)
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.ok) {
      throw new Error(result?.error || "Đã ghi lệnh nhưng chưa gửi được Telegram.");
    }
  }

  async function followMailbox(channel, key, command) {
    const mailbox = firebase + "/ghichu/tasker-" + channel + ".json";
    while (latestMailboxId === command.id) {
      try {
        const response = await request(mailbox);
        if (response.ok) {
          const state = await response.json();
          if (latestMailboxId !== command.id) return;
          if (state === null) {
            saveCommand(channel, {...command, protocol: "mailbox", state: "received"});
            status.textContent = messages.received;
            startStatusWatch(channel, 45000);
            return;
          }
          if (state.id !== command.id && state.sentAt > command.sentAt) {
            status.textContent = messages.superseded;
            return;
          }
          if (state.id === command.id && state.signature === command.signature
            && state.state === "received" && /^[0-9a-f]{64}$/.test(state.receipt)) {
            const bytes = Uint8Array.from(state.receipt.match(/../g), byte => parseInt(byte, 16));
            const message = ["result-v2", command.id, command.slot, command.sentAt, state.state].join("\n");
            const verified = await crypto.subtle.verify("HMAC", key, bytes, encoder.encode(message));
            if (latestMailboxId !== command.id) return;
            if (verified) {
              saveCommand(channel, {...command, protocol: "mailbox", state: "received"});
              status.textContent = messages.received;
              return;
            }
          }
        }
      } catch {
        // The next poll retries a temporary connection failure.
      }
      if (Date.now() >= command.sentAt + ttl + 15000) break;
      await new Promise(resolve => setTimeout(resolve, Date.now() - command.sentAt < 20000 ? 2000 : 5000));
    }
    if (latestMailboxId === command.id) status.textContent = "Hết hạn chờ máy nhận lệnh.";
  }

  async function credentials(value) {
    const secret = encoder.encode(value);
    const channel = hex(await crypto.subtle.digest("SHA-256", secret));
    const key = await crypto.subtle.importKey("raw", secret, {name: "HMAC", hash: "SHA-256"}, false, ["sign", "verify"]);
    return {channel, key};
  }

  function commandUrl(channel, command) {
    return firebase + "/ghichu/tasker-" + channel + "-results/" + command.sentAt + "-" + command.id + ".json";
  }

  function readHistory(channel) {
    try {
      return (JSON.parse(localStorage.getItem(storageKey + "_history_" + channel)) || [])
        .filter(command => Date.now() - command.sentAt < historyAge);
    } catch {
      return [];
    }
  }

  function saveCommand(channel, command) {
    const history = readHistory(channel).filter(item => item.id !== command.id);
    history.push(command);
    writeHistory(channel, history);
  }

  function writeHistory(channel, history) {
    try {
      localStorage.setItem(storageKey + "_history_" + channel, JSON.stringify(history));
    } catch {
      // The current tab can still follow the command without persistent storage.
    }
  }

  function addRow(command) {
    const row = document.createElement("li");
    const label = (command.slot === "stop" ? "Dừng A9" : command.slot === "5h" ? "Non-swap" : command.slot) + " #" + command.id.slice(0, 8);
    results.prepend(row);
    return {row, label};
  }

  async function restore(value) {
    const {channel, key} = await credentials(value);
    if (value !== pair) return;
    for (const command of readHistory(channel)) {
      if (command.protocol === "mailbox") continue;
      if (tracked.has(command.id)) continue;
      tracked.add(command.id);
      const {row, label} = addRow(command);
      display(row, label, messages[command.state] || "Đang kiểm tra trạng thái…");
      if (["sending", "queued", ...activeStates].includes(command.state)) {
        void follow(channel, key, command, row, label);
      }
    }
  }

  async function follow(channel, key, command, row, label) {
    const url = commandUrl(channel, command);
    let received = activeStates.includes(command.state);
    while (true) {
      let checked = false;
      try {
        const response = await request(url);
        if (response.ok) {
          const record = await response.json();
          checked = record?.id === command.id && record.signature === command.signature;
          if (checked && record.state === "queued" && command.state === "sending") {
            command.state = "queued";
            saveCommand(channel, command);
            display(row, label, messages.queued);
          }
          if (checked && [...activeStates, "success", "error", "cancelled", "superseded"].includes(record.state)
            && /^[0-9a-f]{64}$/.test(record.receipt)) {
            const bytes = Uint8Array.from(record.receipt.match(/../g), byte => parseInt(byte, 16));
            const message = ["result-v2", command.id, command.slot, command.sentAt, record.state].join("\n");
            if (await crypto.subtle.verify("HMAC", key, bytes, encoder.encode(message))) {
              received = true;
              if (command.state !== record.state) {
                command.state = record.state;
                saveCommand(channel, command);
              }
              if (!activeStates.includes(record.state) || Date.now() - command.sentAt < 15 * 60 * 1000) {
                display(row, label, messages[record.state]);
              }
              if (!activeStates.includes(record.state)) return;
            }
          }
        }
      } catch {
        // An interrupted status read is retried within the observation window.
      }

      const age = Date.now() - command.sentAt;
      if (age >= ttl + 15000 && !received) {
        display(row, label, checked ? "Hết hạn chờ nhận lệnh." : "Chưa xác nhận được trạng thái.");
      }
      if (received && age >= 15 * 60 * 1000) {
        display(row, label, messages[command.state] + " Chưa có kết quả cuối.");
      }
      if (age >= historyAge) {
        return;
      }
      await new Promise(resolve => setTimeout(resolve, age < (received ? 15 * 60 * 1000 : ttl + 15000) ? 4000 : 60000));
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const value = document.getElementById("tasker-key").value.trim().toLowerCase();
    if (!pairPattern.test(value)) return;
    pair = value;
    localStorage.setItem(storageKey, pair);
    form.reset();
    form.hidden = true;
    status.textContent = "";
    updateButtons();
    if (usesResultsQueue) void restore(pair).catch(() => {});
  });

  panel.addEventListener("click", async event => {
    const button = event.target.closest("button[data-tasker-slot]");
    if (!button || button.disabled) return;
    const slot = button.dataset.taskerSlot;
    const value = pair;
    if (usesResultsQueue && !wakeUrl) {
      status.textContent = "Ch\u01b0a c\u1ea5u h\u00ecnh \u0111\u1ecba ch\u1ec9 g\u1eedi Pushbullet.";
      return;
    }
    updateButtons(true);
    status.textContent = "Đang gửi lệnh…";
    try {
      const {channel, key} = await credentials(value);
      const sentAt = Date.now();
      if (usesResultsQueue) {
        const latest = readHistory(channel).reduce((last, command) => Math.max(last, command.sentAt), 0);
        checkReplacement(latest, sentAt);
      }
      const id = crypto.randomUUID();
      const fields = [id, slot, sentAt];
      if (usesResultsQueue) fields.unshift("command-v2");
      const signature = hex(await crypto.subtle.sign("HMAC", key, encoder.encode(fields.join("\n"))));
      const payload = {id, slot, sentAt, signature};
      if (!usesResultsQueue) {
        await replaceMailbox(channel, payload);
        latestMailboxId = id;
        saveCommand(channel, {...payload, protocol: "mailbox", state: "queued"});
        try {
          await wakeViaBridge(payload);
          status.textContent = "Đã báo qua Telegram, đang chờ điện thoại nhận…";
        } catch (error) {
          status.textContent = error.message || "Đã ghi lệnh nhưng chưa báo được Telegram.";
        }
        void followMailbox(channel, key, payload);
        return;
      }
      const command = {id, slot, sentAt, signature, state: "sending"};
      const url = commandUrl(channel, command);
      tracked.add(id);
      const {row, label} = addRow(command);
      saveCommand(channel, command);
      try {
        const response = await request(url, {
          method: "PUT",
          headers: {"Content-Type": "application/json", "If-Match": "null_etag"},
          body: JSON.stringify({...command, state: "queued"})
        });
        if (response.status >= 400 && response.status < 500) {
          display(row, label, "Máy chủ từ chối ghi lệnh.");
          writeHistory(channel, readHistory(channel).filter(item => item.id !== id));
          status.textContent = "";
          return;
        }
        if (response.ok) {
          command.state = "queued";
          saveCommand(channel, command);
        }
        display(row, label, response.ok ? messages.queued : "Chưa xác nhận gửi được lệnh.");
      } catch {
        display(row, label, "Chưa xác nhận gửi được lệnh.");
      }
      status.textContent = "";
      if (command.state === "queued") {
        try {
          await sendWake(payload);
        } catch (error) {
          status.textContent = error.message || "Đã ghi lệnh nhưng chưa gửi được Pushbullet.";
        }
      }
      void follow(channel, key, command, row, label);
    } catch (error) {
      status.textContent = error.message || "Gửi lệnh thất bại.";
    } finally {
      updateButtons();
    }
  });

  updateButtons();
  if (usesResultsQueue && pair && globalThis.crypto?.subtle) void restore(pair).catch(() => {});
  if (!usesResultsQueue && pair && globalThis.crypto?.subtle) void restoreMailbox(pair).catch(() => {});
})();
