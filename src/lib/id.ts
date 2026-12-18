/**
 * Generates a UUID v4. Uses the Web Crypto API, which Node provides and the app
 * installs on React Native through `installCryptoPolyfill` (see src/db/client.ts).
 */
export function generateId(): string {
  return globalThis.crypto.randomUUID();
}
