/**
 * /clipper (.arch/0020): text and files from one browser to another over a
 * WebRTC data channel. The two devices find each other through PeerJS's
 * public pairing service, which relays only the offer and answer (codes and
 * network addresses); what is sent goes device to device, encrypted, and is
 * never stored. Google's STUN server tells each device its public address.
 * There is no relay (TURN): when two networks cannot reach each other, the
 * page says so.
 *
 * Everything that comes from the other device is put on the page as text
 * (textContent), never as HTML, and files are kept as downloads (safeType).
 */
import { CHUNK, brokerId, codeOf, newCode, proof, readCode, safeType, showCode, size } from "../../lib/clipper/code.ts";

const BROKER = "wss://0.peerjs.com:443/peerjs";
const ICE: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
/** How long a connection may take before the page gives up on it. */
const PATIENCE = 20_000;

const root = document.querySelector<HTMLElement>("[data-clipper]");
if (root) start(root);

type Words = Record<string, string>;
type Status = "starting" | "ready" | "connecting" | "connected" | "error";

function start(root: HTMLElement) {
  const w = JSON.parse(root.querySelector("[data-words]")!.textContent!) as Words;
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const ui = {
    dot: $("[data-dot]"),
    state: $("[data-state]"),
    hint: $("[data-hint]"),
    retry: $<HTMLButtonElement>("[data-retry]"),
    leave: $<HTMLButtonElement>("[data-leave]"),
    pair: $("[data-pair]"),
    code: $("[data-code]"),
    copyCode: $<HTMLButtonElement>("[data-copy-code]"),
    copyLink: $<HTMLButtonElement>("[data-copy-link]"),
    showQr: $<HTMLButtonElement>("[data-show-qr]"),
    renew: $<HTMLButtonElement>("[data-renew]"),
    qr: $("[data-qr]"),
    form: $<HTMLFormElement>("[data-connect]"),
    peer: $<HTMLInputElement>("[data-peer]"),
    pin: $<HTMLInputElement>("[data-pin]"),
    go: $<HTMLButtonElement>("[data-go]"),
    share: $("[data-share]"),
    text: $<HTMLTextAreaElement>("[data-text]"),
    paste: $<HTMLButtonElement>("[data-paste]"),
    sendText: $<HTMLButtonElement>("[data-send-text]"),
    drop: $("[data-drop]"),
    files: $<HTMLInputElement>("[data-files]"),
    auto: $<HTMLInputElement>("[data-auto]"),
    list: $("[data-list]"),
    empty: $("[data-empty]"),
    clear: $<HTMLButtonElement>("[data-clear]"),
  };
  root.querySelector<HTMLElement>("[data-ui]")!.hidden = false;

  let code = "";
  let ws: WebSocket | null = null;
  let beat = 0;
  let pc: RTCPeerConnection | null = null;
  let dc: RTCDataChannel | null = null;
  let other = "";
  /** The pairing service's name for the current offer and its answer. */
  let connectionId = "";
  let verified = false;
  let timer = 0;
  let tries = 0;
  /** A code from a link (#CODE) to connect to as soon as this device is ready. */
  let pending = readCode(location.hash);
  if (pending) {
    ui.peer.value = showCode(pending);
    history.replaceState(null, "", location.pathname + location.search);
  }

  // --- Status -------------------------------------------------------------

  function status(s: Status, text: string, hint = "") {
    root.dataset.status = s;
    ui.state.textContent = text;
    ui.hint.textContent = hint;
    ui.hint.hidden = !hint;
    ui.retry.hidden = s !== "error";
    ui.leave.hidden = s !== "connected";
    ui.pair.hidden = s === "connected";
    const on = s === "connected";
    ui.share.classList.toggle("off", !on);
    ui.text.disabled = !on;
    ui.sendText.disabled = !on || !ui.text.value.trim();
    ui.files.disabled = !on;
    ui.go.disabled = s === "starting" || s === "connecting";
  }

  // --- The pairing service ------------------------------------------------

  function register() {
    stopBroker();
    code = newCode();
    ui.code.textContent = showCode(code);
    ui.qr.hidden = true;
    ui.qr.replaceChildren();
    ui.showQr.setAttribute("aria-expanded", "false");
    status("starting", w.starting);
    const token = Math.random().toString(36).slice(2);
    const socket = new WebSocket(`${BROKER}?key=peerjs&id=${brokerId(code)}&token=${token}&version=1.5.4`);
    ws = socket;
    socket.onmessage = (e) => {
      let m: { type: string; src?: string; payload?: any };
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (m.type === "OPEN") {
        tries = 0;
        status("ready", w.ready, w.readyHint);
        if (pending) {
          const to = pending;
          pending = null;
          call(to);
        }
      } else if (m.type === "ID-TAKEN") {
        if (++tries < 3) register();
        else status("error", w.down, w.downHint);
      } else if (m.type === "ERROR") {
        status("error", w.down, w.downHint);
      } else if (m.type === "OFFER" || m.type === "ANSWER" || m.type === "EXPIRE") {
        const from = m.src ? codeOf(m.src) : null;
        if (from) relayed(m.type, from, m.payload);
      }
    };
    socket.onclose = () => {
      if (ws !== socket) return;
      clearInterval(beat);
      ws = null;
      // Once two devices are connected they no longer need the service.
      if (root.dataset.status !== "connected") status("error", w.down, w.downHint);
    };
    beat = window.setInterval(() => socket.readyState === WebSocket.OPEN && socket.send('{"type":"HEARTBEAT"}'), 5000);
  }

  function stopBroker() {
    clearInterval(beat);
    const socket = ws;
    ws = null;
    socket?.close();
  }

  /**
   * An offer or answer, through the pairing service. Since late 2026 the
   * service relays only messages shaped as the PeerJS library sends them, and
   * closes the socket of a client that sends anything less: an offer needs
   * type "data", a connectionId, a label, reliable and serialization beside
   * its sdp; an answer, the type and the offer's connectionId.
   */
  function signal(type: "OFFER" | "ANSWER", to: string, sdp: RTCSessionDescription | null) {
    const payload =
      type === "OFFER"
        ? { sdp, type: "data", connectionId, label: connectionId, reliable: true, serialization: "binary" }
        : { sdp, type: "data", connectionId };
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, payload, dst: brokerId(to) }));
  }

  // --- The connection -----------------------------------------------------

  /** The local description once it holds every network address it will. */
  async function gathered(conn: RTCPeerConnection) {
    if (conn.iceGatheringState !== "complete") {
      await new Promise<void>((done) => {
        const t = setTimeout(done, 4000);
        conn.addEventListener("icegatheringstatechange", () => {
          if (conn.iceGatheringState === "complete") (clearTimeout(t), done());
        });
      });
    }
    return conn.localDescription;
  }

  function newConnection(to: string) {
    hangUp();
    other = to;
    verified = false;
    const conn = new RTCPeerConnection({ iceServers: ICE });
    pc = conn;
    conn.onconnectionstatechange = () => {
      if (pc !== conn) return;
      if (conn.connectionState === "failed") fail(w.blocked, w.blockedHint);
      if (conn.connectionState === "disconnected" && verified) left();
    };
    clearTimeout(timer);
    timer = window.setTimeout(() => pc === conn && !verified && fail(w.blocked, w.blockedHint), PATIENCE);
    return conn;
  }

  async function call(to: string) {
    if (to === code) return status("ready", w.ready, w.self);
    status("connecting", w.connecting.replace("{code}", showCode(to)));
    const conn = newConnection(to);
    connectionId = `dc_${Math.random().toString(36).slice(2, 12)}`;
    attach(conn.createDataChannel("clip", { ordered: true }));
    await conn.setLocalDescription(await conn.createOffer());
    const sdp = await gathered(conn);
    if (pc === conn) signal("OFFER", to, sdp);
  }

  async function relayed(type: string, from: string, payload: any) {
    if (type === "EXPIRE") {
      if (from === other && !verified) fail(w.notFound, w.notFoundHint);
      return;
    }
    if (type === "OFFER") {
      // One other device at a time; a second one gets no answer and gives up.
      if (verified || root.dataset.status === "connecting") return;
      status("connecting", w.connecting.replace("{code}", showCode(from)));
      const conn = newConnection(from);
      connectionId = typeof payload?.connectionId === "string" ? payload.connectionId : `dc_${Math.random().toString(36).slice(2, 12)}`;
      conn.ondatachannel = (e) => attach(e.channel);
      try {
        await conn.setRemoteDescription(payload.sdp);
        await conn.setLocalDescription(await conn.createAnswer());
        const sdp = await gathered(conn);
        if (pc === conn) signal("ANSWER", from, sdp);
      } catch {
        fail(w.blocked, w.blockedHint);
      }
      return;
    }
    if (type === "ANSWER" && pc && from === other && pc.signalingState === "have-local-offer") {
      try {
        await pc.setRemoteDescription(payload.sdp);
      } catch {
        fail(w.blocked, w.blockedHint);
      }
    }
  }

  function attach(channel: RTCDataChannel) {
    dc = channel;
    channel.binaryType = "arraybuffer";
    channel.bufferedAmountLowThreshold = 1 << 20;
    channel.onopen = async () => channel.send(JSON.stringify({ t: "hello", proof: await proof(ui.pin.value, code, other) }));
    channel.onclose = () => dc === channel && verified && left();
    channel.onmessage = (e) => received(channel, e.data);
  }

  function fail(text: string, hint: string) {
    hangUp();
    status("error", text, hint);
  }

  function left() {
    hangUp();
    status(ws ? "ready" : "error", ws ? w.left : w.down, ws ? w.readyHint : w.downHint);
  }

  function hangUp() {
    clearTimeout(timer);
    const conn = pc;
    pc = null;
    dc = null;
    verified = false;
    conn?.close();
    incoming = null;
  }

  // --- What is sent -------------------------------------------------------

  let incoming: { name: string; size: number; type: string; parts: ArrayBuffer[]; got: number; item: Item } | null = null;

  async function received(channel: RTCDataChannel, data: string | ArrayBuffer) {
    if (typeof data !== "string") {
      if (!verified || !incoming) return;
      incoming.parts.push(data);
      incoming.got += data.byteLength;
      incoming.item.progress(incoming.got / incoming.size);
      return;
    }
    let m: any;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (m.t === "hello") {
      if (m.proof !== (await proof(ui.pin.value, code, other))) {
        channel.send(JSON.stringify({ t: "bye", why: "pin" }));
        return fail(w.pinWrong, w.pinHint);
      }
      verified = true;
      clearTimeout(timer);
      status("connected", w.connected.replace("{code}", showCode(other)), w.connectedHint);
      ui.text.focus({ preventScroll: true });
      return;
    }
    if (m.t === "bye") return fail(w.pinWrong, w.pinHint);
    if (!verified) return;
    if (m.t === "text" && typeof m.text === "string") {
      add("in", "text").textBody(m.text);
      if (ui.auto.checked) copy(m.text, null);
    } else if (m.t === "file" && typeof m.name === "string" && Number.isFinite(m.size)) {
      const item = add("in", "file");
      item.fileHead(m.name, m.size);
      incoming = { name: m.name, size: m.size, type: String(m.type ?? ""), parts: [], got: 0, item };
      if (m.size === 0) item.progress(1);
    } else if (m.t === "end" && incoming) {
      const f = incoming;
      incoming = null;
      f.item.done(new Blob(f.parts, { type: safeType(f.type) }), f.name);
    }
  }

  /** Files go one after another, each as a header, its pieces and an end. */
  let queue = Promise.resolve();

  function sendFiles(files: FileList | File[]) {
    for (const file of files) {
      const item = add("out", "file");
      item.fileHead(file.name, file.size);
      queue = queue.then(() => sendFile(file, item)).catch(() => item.failed());
    }
  }

  async function sendFile(file: File, item: Item) {
    const channel = dc;
    if (!channel || !verified || channel.readyState !== "open") return item.failed();
    channel.send(JSON.stringify({ t: "file", name: file.name, size: file.size, type: file.type }));
    for (let at = 0; at < file.size; at += CHUNK) {
      if (channel.bufferedAmount > 4 << 20) {
        await new Promise((r) => channel.addEventListener("bufferedamountlow", r, { once: true }));
      }
      if (channel.readyState !== "open") return item.failed();
      channel.send(await file.slice(at, at + CHUNK).arrayBuffer());
      item.progress(Math.max(0, at + CHUNK - channel.bufferedAmount) / file.size);
    }
    channel.send(JSON.stringify({ t: "end" }));
    // Done once the last piece has left this device.
    while (channel.bufferedAmount > 0 && channel.readyState === "open") await new Promise((r) => setTimeout(r, 100));
    item.sent();
  }

  function sendText() {
    const text = ui.text.value;
    if (!text.trim() || !dc || !verified) return;
    dc.send(JSON.stringify({ t: "text", text }));
    add("out", "text").textBody(text);
    ui.text.value = "";
    ui.sendText.disabled = true;
  }

  // --- The list of what was sent and received -----------------------------

  interface Item {
    textBody(text: string): void;
    fileHead(name: string, bytes: number): void;
    progress(share: number): void;
    done(blob: Blob, name: string): void;
    sent(): void;
    failed(): void;
  }

  function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = "") {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function button(label: string, onClick: (b: HTMLButtonElement) => void) {
    const b = el("button", "button quiet small", label);
    b.type = "button";
    b.addEventListener("click", () => onClick(b));
    return b;
  }

  function add(dir: "in" | "out", kind: "text" | "file"): Item {
    ui.empty.hidden = true;
    ui.clear.hidden = false;
    const li = el("li", `item ${dir} ${kind}`);
    const icon = (ui.list.querySelector(`template[data-icon="${kind}"]`) as HTMLTemplateElement).content.cloneNode(true);
    const tile = el("span", "kind");
    tile.append(icon);
    const body = el("div", "body");
    const meta = el("p", "meta", dir === "in" ? w.got : w.sent);
    const actions = el("div", "actions");
    body.append(meta);
    li.append(tile, body, actions);
    ui.list.prepend(li);
    let bar: HTMLProgressElement | null = null;
    return {
      textBody(text) {
        body.append(el("p", "text", text));
        actions.append(button(w.copy, (b) => copy(text, b)));
      },
      fileHead(name, bytes) {
        body.append(el("p", "name", name));
        meta.textContent += ` · ${size(bytes)}`;
        bar = el("progress", "bar");
        bar.max = 1;
        bar.value = 0;
        bar.setAttribute("aria-label", name);
        body.append(bar);
      },
      progress(share) {
        if (bar) bar.value = Math.min(1, share);
      },
      done(blob, name) {
        bar?.remove();
        const a = el("a", "button small", w.download);
        a.href = URL.createObjectURL(blob);
        a.download = name;
        actions.append(a);
      },
      sent() {
        bar?.remove();
        meta.textContent += ` · ${w.delivered}`;
      },
      failed() {
        bar?.remove();
        meta.textContent += ` · ${w.notSent}`;
        li.classList.add("failed");
      },
    };
  }

  async function copy(text: string, b: HTMLButtonElement | null) {
    try {
      await navigator.clipboard.writeText(text);
      if (b) flash(b, w.copied);
    } catch {
      if (b) flash(b, w.copyFailed);
    }
  }

  function flash(b: HTMLButtonElement, text: string) {
    const label = b.dataset.label ?? b.textContent ?? "";
    b.dataset.label = label;
    b.textContent = text;
    setTimeout(() => (b.textContent = label), 1500);
  }

  // --- QR code (its library loads only when asked for) ---------------------

  async function showQr() {
    if (!ui.qr.hidden) {
      ui.qr.hidden = true;
      ui.showQr.setAttribute("aria-expanded", "false");
      return;
    }
    const { default: qrcode } = await import("qrcode-generator");
    const qr = qrcode(0, "M");
    qr.addData(link());
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${n + 4} ${n + 4}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", w.qrLabel.replace("{code}", showCode(code)));
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
    const caption = el("p", "qr-note", w.qrNote);
    ui.qr.replaceChildren(svg, caption);
    ui.qr.hidden = false;
    ui.showQr.setAttribute("aria-expanded", "true");
  }

  const link = () => `${location.origin}${location.pathname}#${code}`;

  // --- Wiring -------------------------------------------------------------

  ui.copyCode.addEventListener("click", () => copy(code, ui.copyCode));
  ui.copyLink.addEventListener("click", () => copy(link(), ui.copyLink));
  ui.showQr.addEventListener("click", showQr);
  ui.renew.addEventListener("click", () => (hangUp(), register()));
  ui.retry.addEventListener("click", () => (ws ? status("ready", w.ready, w.readyHint) : register()));
  ui.leave.addEventListener("click", () => {
    dc?.close();
    left();
  });
  ui.peer.addEventListener("input", () => {
    const c = readCode(ui.peer.value);
    ui.peer.setCustomValidity(c || !ui.peer.value ? "" : w.badCode);
  });
  ui.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const c = readCode(ui.peer.value);
    if (!c) {
      ui.peer.setCustomValidity(w.badCode);
      ui.peer.reportValidity();
      return;
    }
    ui.peer.value = showCode(c);
    if (ws?.readyState === WebSocket.OPEN) call(c);
    else (pending = c), register();
  });
  ui.text.addEventListener("input", () => (ui.sendText.disabled = !verified || !ui.text.value.trim()));
  ui.text.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) (e.preventDefault(), sendText());
  });
  ui.sendText.addEventListener("click", sendText);
  if (navigator.clipboard?.readText) {
    ui.paste.hidden = false;
    ui.paste.addEventListener("click", async () => {
      try {
        ui.text.value += await navigator.clipboard.readText();
        ui.text.dispatchEvent(new Event("input"));
      } catch {
        flash(ui.paste, w.pasteFailed);
      }
    });
  }
  ui.files.addEventListener("change", () => {
    if (ui.files.files?.length) sendFiles([...ui.files.files]);
    ui.files.value = "";
  });
  // A file dropped anywhere on the page is the page's, paired or not. Left
  // to the browser, a dropped file is opened as a file:/// address, which a
  // website may not do: Firefox shows a security error instead.
  const carriesFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files") ?? false;
  addEventListener("dragover", (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = "copy";
    ui.drop.classList.toggle("over", verified);
  });
  addEventListener("dragleave", (e) => {
    if (!e.relatedTarget) ui.drop.classList.remove("over");
  });
  addEventListener("drop", (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    ui.drop.classList.remove("over");
    if (!verified) {
      ui.hint.textContent = w.pairFirst;
      ui.hint.hidden = false;
      return;
    }
    if (e.dataTransfer?.files.length) sendFiles([...e.dataTransfer.files]);
  });
  ui.clear.addEventListener("click", () => {
    ui.list.querySelectorAll("li").forEach((li) => {
      li.querySelectorAll("a[href^='blob:']").forEach((a) => URL.revokeObjectURL((a as HTMLAnchorElement).href));
      li.remove();
    });
    ui.empty.hidden = false;
    ui.clear.hidden = true;
  });
  addEventListener("pagehide", () => (hangUp(), stopBroker()));

  if (!("RTCPeerConnection" in window)) return status("error", w.noRtc, "");
  register();
}
