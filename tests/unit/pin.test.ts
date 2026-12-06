import { it, expect } from "vitest";
import { createPin, verifyPin } from "../../src/services/pin";
it("PIN con salt indipendente e verifica senza salvare il codice", async () => {
  const a = await createPin("123456"),
    b = await createPin("123456");
  expect(a.salt).not.toEqual(b.salt);
  expect(a.hash).not.toEqual(b.hash);
  expect(await verifyPin("123456", a)).toBe(true);
  expect(await verifyPin("654321", a)).toBe(false);
  await expect(createPin("123")).rejects.toThrow();
});
