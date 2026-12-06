export type PinConfig = { salt: number[]; hash: number[] };
async function derive(pin: string, salt: number[]) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: new Uint8Array(salt),
          iterations: 150000,
          hash: "SHA-256",
        },
        key,
        256,
      ),
    ),
  );
}
export async function createPin(pin: string): Promise<PinConfig> {
  if (!/^\d{6}$/.test(pin)) throw Error("Usa un PIN di sei cifre");
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await derive(pin, salt) };
}
export async function verifyPin(pin: string, config: PinConfig) {
  const hash = await derive(pin, config.salt);
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash[i] ^ config.hash[i];
  return diff === 0;
}
