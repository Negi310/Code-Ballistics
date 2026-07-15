type RuntimeCrypto = Pick<Crypto, 'getRandomValues'> & {
  randomUUID?: () => string;
};

function bytesToUuid(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

/**
 * Creates an RFC 4122 v4 UUID on HTTP origins too. `getRandomValues` is the one
 * Web Crypto primitive browsers expose outside secure contexts; no Math.random
 * fallback is used because entity and deterministic-seed IDs need real entropy.
 */
export function createRuntimeId(
  provider: RuntimeCrypto | undefined = globalThis.crypto,
): string {
  if (!provider) throw new Error('Web Crypto is required to create runtime IDs.');

  if (typeof provider.randomUUID === 'function') {
    try {
      return provider.randomUUID();
    } catch {
      // Some browsers expose randomUUID but reject it on a non-secure origin.
    }
  }

  const bytes = provider.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytesToUuid(bytes);
}
