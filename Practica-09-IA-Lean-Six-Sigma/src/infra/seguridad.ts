// Seguridad local con WebCrypto (disponible en Electron, navegadores y Node).
// Contraseñas: PBKDF2-SHA256, 120 000 iteraciones, sal aleatoria de 16 bytes (solo se guarda el hash).
// Clave de la API de IA: AES-GCM 256 con clave derivada (PBKDF2) de una contraseña de protección; se guarda solo el cifrado.
const ITER = 120_000;
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const deb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const azar = (n: number) => crypto.getRandomValues(new Uint8Array(n));

async function derivar(clave: string, sal: Uint8Array, uso: 'bits' | 'aes'): Promise<ArrayBuffer | CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const alg = { name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' };
  return uso === 'bits' ? crypto.subtle.deriveBits(alg, base, 256) : crypto.subtle.deriveKey(alg, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function hashContrasena(c: string, salB64?: string): Promise<{ sal: string; hash: string }> {
  const sal = salB64 ? deb64(salB64) : azar(16); const bits = await derivar(c, sal, 'bits') as ArrayBuffer;
  return { sal: b64(sal), hash: b64(new Uint8Array(bits)) };
}
export async function verificarContrasena(c: string, sal: string, hash: string) { const h = await hashContrasena(c, sal); return h.hash === hash; }
/** Reglas mínimas de contraseña (ISO/IEC 27001 · control de acceso). */
export function validarContrasena(c: string): string | null {
  if (c.length < 8) return 'Use al menos 8 caracteres.'; if (!/[A-Za-z]/.test(c) || !/\d/.test(c)) return 'Combine letras y números.'; return null;
}
export interface Cifrado { sal: string; iv: string; datos: string }
export async function cifrar(texto: string, contrasena: string): Promise<Cifrado> {
  const sal = azar(16), iv = azar(12); const k = await derivar(contrasena, sal, 'aes') as CryptoKey;
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(texto));
  return { sal: b64(sal), iv: b64(iv), datos: b64(new Uint8Array(c)) };
}
export async function descifrar(c: Cifrado, contrasena: string): Promise<string> {
  const k = await derivar(contrasena, deb64(c.sal), 'aes') as CryptoKey;
  try { const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(c.iv) }, k, deb64(c.datos)); return new TextDecoder().decode(p); }
  catch { throw new Error('Contraseña de protección incorrecta.'); }
}
