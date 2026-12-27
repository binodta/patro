/**
 * /clipper's pairing codes and the small rules both devices must agree on
 * (.arch/0020). Pure, so the tests can run it; the page's script does the
 * WebRTC and the pairing service.
 */

/** Letters and digits that cannot be read as each other: no I, L, O, 0 or 1. */
export const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const LENGTH = 6;

/** A new random code, from the browser's (or Node's) secure random numbers. */
export function newCode(random: (bytes: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  let code = "";
  // Rejection sampling, so every letter is as likely as the others.
  const limit = 256 - (256 % ALPHABET.length);
  while (code.length < LENGTH) {
    for (const byte of random(new Uint8Array(16))) {
      if (byte < limit && code.length < LENGTH) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return code;
}

/**
 * The code in what a reader typed or pasted: any case, with spaces or dashes,
 * or a whole link to this page ending in #CODE. Null when it is not a code.
 */
export function readCode(input: string): string | null {
  const hash = input.match(/#([A-Za-z0-9 -]+)\s*$/);
  const text = (hash ? hash[1] : input).toUpperCase().replace(/[\s-]/g, "");
  return text.length === LENGTH && [...text].every((c) => ALPHABET.includes(c)) ? text : null;
}

/** "K7P2QM" as "K7P 2QM", easier to read out and type. */
export const showCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

/**
 * The name the pairing service knows a device by. The prefix keeps 400bc.com's
 * codes apart from every other site's on the same public service.
 */
export const brokerId = (code: string) => `400bc-clip-${code}`;
export const codeOf = (id: string) => (id.startsWith("400bc-clip-") ? id.slice("400bc-clip-".length) : null);

/**
 * What each device sends first, to show it has the same PIN (or none) as the
 * other: a hash of the PIN and both codes, so the PIN itself never travels.
 */
export async function proof(pin: string, a: string, b: string): Promise<string> {
  const data = new TextEncoder().encode(["400bc-clipper", pin.trim(), ...[a, b].sort()].join("|"));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return [...hash].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** A file's size in B, KB, MB or GB, one decimal from KB up. */
export function size(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) {
    n /= 1024;
    u++;
  }
  return u === 0 ? `${n} B` : `${n.toFixed(1)} ${units[u]}`;
}

/**
 * The type a received file is kept as. A page's own address could open an
 * HTML or SVG file sent by someone else and run it as 400bc.com, so only
 * plain picture types keep theirs; everything else is a download.
 */
export const safeType = (type: string) => (/^image\/(png|jpeg|gif|webp|avif)$/.test(type) ? type : "application/octet-stream");

/** Pieces a file is sent in: small enough for every browser's data channel. */
export const CHUNK = 16 * 1024;
