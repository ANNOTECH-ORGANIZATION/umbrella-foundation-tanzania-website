/**
 * Password hashing for admin accounts: PBKDF2-SHA256 with a random salt (Web Crypto, so the
 * same code runs in Cloudflare and in Node for scripts/admin-create.mjs). 100 000 iterations
 * is the most the Cloudflare runtime allows.
 */
const ITERATIONS = 100_000;
const enc = new TextEncoder();

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256$${ITERATIONS}$${b64(salt)}$${b64(await derive(password, salt, ITERATIONS))}`;
}

/** Constant-time compare, so the time taken says nothing about how close a guess was. */
function same(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2-sha256" || !iter || !salt || !hash) return false;
  return same(await derive(password, unb64(salt), Number(iter)), unb64(hash));
}

/** A stored hash for an account that does not exist: checking against it takes the usual time. */
export const DUMMY_HASH =
  "pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

// No 0/O, 1/l/I: easy to read out over the phone.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A one-time password like "k7Fq-2mPx-Wd9s-Hn4b" (about 94 bits). */
export function oneTimePassword(): string {
  const out: string[] = [];
  const max = 256 - (256 % ALPHABET.length);
  while (out.length < 16) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) {
      if (b < max && out.length < 16) out.push(ALPHABET[b % ALPHABET.length]!);
    }
  }
  return out.join("").match(/.{4}/g)!.join("-");
}

/** Why a new password is refused, or null if it is fine. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 10) return "Use at least 10 characters / Tumia herufi 10 au zaidi.";
  if (password.length > 200) return "That password is too long / Nenosiri ni refu mno.";
  const name = email.split("@")[0]!.toLowerCase();
  if (name.length >= 4 && password.toLowerCase().includes(name))
    return "Do not use your email name in the password / Usitumie jina la barua pepe yako.";
  if (/^(.)\1+$/.test(password) || /^(?:0123456789|1234567890|password|nenosiri)/i.test(password))
    return "That password is too easy to guess / Nenosiri hilo ni rahisi kukisia.";
  return null;
}
