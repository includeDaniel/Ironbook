import { randomUUID } from 'expo-crypto';

/** Makes `crypto.randomUUID` available on React Native when the runtime lacks it. */
export function installCryptoPolyfill(): void {
  if (typeof globalThis.crypto?.randomUUID === 'function') return;
  const current = (globalThis.crypto ?? {}) as Crypto;
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: Object.assign(current, { randomUUID }),
  });
}
