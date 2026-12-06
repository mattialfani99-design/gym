import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
mkdirSync("public/icons", { recursive: true });
function crc32(b) {
  let c = 0xffffffff;
  for (const byte of b) {
    c ^= byte;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const b = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([b, data])));
  return Buffer.concat([len, b, data, crc]);
}
function png(n) {
  const data = Buffer.alloc((n * 4 + 1) * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * (n * 4 + 1) + 1 + x * 4;
      const u = x / n,
        v = y / n;
      const mark =
        v > 0.27 &&
        v < 0.73 &&
        ((u > 0.23 && u < 0.32) ||
          (u > 0.67 && u < 0.76) ||
          (Math.abs(u - (0.3 + (v - 0.28) * 0.43)) < 0.055 && v < 0.58) ||
          (Math.abs(u - (0.69 - (v - 0.28) * 0.43)) < 0.055 && v < 0.58));
      data[i] = mark ? 184 : 16;
      data[i + 1] = mark ? 236 : 23;
      data[i + 2] = mark ? 134 : 19;
      data[i + 3] = 255;
    }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(n);
  header.writeUInt32BE(n, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(data)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
for (const n of [180, 192, 512])
  writeFileSync(
    "public/icons/" +
      (n === 180 ? "apple-touch-icon.png" : "icon-" + n + ".png"),
    png(n),
  );
writeFileSync(
  "public/icons/icon.svg",
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="100" fill="#101713"/><path d="M125 365V145l131 145 131-145v220" stroke="#b8ec86" stroke-width="45" fill="none"/></svg>',
);
console.log("Icone originali generate: 180, 192, 512 px");
