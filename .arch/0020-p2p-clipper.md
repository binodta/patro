# 0020: P2P Clipper, text and files between a reader's own devices

Status: proposed (Dec 2026). Applies to `apps/tools` (`/clipper`).

## Why

The owner asked for the P2P Clipper on his portfolio site
(binodbomjan.com.np/clipper) on 400bc.com, redesigned to match the tool
pages (`.arch/0018`). Its source was not in a repository this work could
reach, so `/clipper` is a new build of the same idea: a six-letter code per
device, an optional PIN that both sides must share, a QR code, text with
copy and auto-copy, and files.

## How

- **Direct, over WebRTC.** One data channel per pair, ordered. Text is a JSON
  message; a file is a JSON header, 16 KB binary pieces (every browser's safe
  size) with back-pressure on `bufferedAmount`, and an end. DTLS encrypts it.
- **Pairing through PeerJS's public server** (`wss://0.peerjs.com/peerjs`),
  spoken directly over its WebSocket protocol (OPEN, OFFER, ANSWER, EXPIRE,
  HEARTBEAT) in about a hundred lines, not the 25 KB PeerJS library. Each
  device registers as `400bc-clip-<CODE>`, so codes cannot meet another
  site's on the same server. The offer and answer carry every ICE candidate
  (no trickle), so only two messages pass. EXPIRE means no such device.
- **STUN only:** Google's `stun.l.google.com:19302`. There is no TURN relay,
  so nothing the reader sends ever passes through a server; when two networks
  cannot reach each other the page says so and suggests a hotspot.
- **PIN:** each side sends SHA-256 of the PIN and both codes first; a
  mismatch closes the connection before anything else is read. The PIN never
  travels.
- **Safe to show:** what the other device sends is put on the page as text,
  never HTML, and a received file keeps its own type only if it is a plain
  picture (`safeType`); anything else is a download, so a sent HTML or SVG
  file cannot run as 400bc.com.
- **Nothing stored:** a new code every visit, no storage, no history.
- **QR code:** a link to this page with `#CODE`, which the phone's own camera
  opens and the page then connects to. `qrcode-generator` (MIT) is imported
  only when the QR button is pressed, so the page's first view is unchanged.

## What this changes

`.arch/0001` §2 rules out a server of our own. This adds none, but it is the
first page whose working depends on outside services (the pairing server and
STUN), and they see the reader's IP address. `/privacy` says so, in the same
commit. If PeerJS's public server goes, a self-hosted PeerJS server on the
cluster is a drop-in: change `BROKER` in `views/clipper/clipper.ts`.
