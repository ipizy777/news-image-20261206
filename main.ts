import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1048576;

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const dest = join(outDir, "entry.png");

const data = readFileSync(src);

if (data.length > MAX_BYTES) {
  throw new Error(`entry.png is ${data.length} bytes, over the 1 MiB cap`);
}
if (data.length < 8 || !data.subarray(0, 8).equals(PNG_SIGNATURE)) {
  throw new Error("entry.png does not start with the PNG signature");
}
if (data.length < 33 || data.toString("ascii", 12, 16) !== "IHDR") {
  throw new Error("entry.png has no IHDR chunk");
}
const width = data.readUInt32BE(16);
const height = data.readUInt32BE(20);
if (width > 1024 || height > 1024) {
  throw new Error(`entry.png is ${width}x${height}, over the 1024x1024 cap`);
}
// v2: the poster is drawn for exactly one square frame.
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, expected exactly 1024x1024`);
}
// v2: the file must carry real image data, not just a header.
if (data.indexOf(Buffer.from("IDAT")) < 0) {
  throw new Error("entry.png has no IDAT chunk (no image data)");
}
const iend = data.lastIndexOf(Buffer.from("IEND"));
if (iend < 0 || iend + 8 !== data.length) {
  throw new Error("entry.png does not end with a complete IEND chunk");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(dest, data);
