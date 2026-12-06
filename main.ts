// news-image-20261206 v3 entrypoint: copies the drawn poster to the output dir.
// Node standard library only; no network, no environment secrets.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_MAGIC = "89504e470d0a1a0a";
const BYTE_CAP = 1048576;
const PIXEL_CAP = 1024;

function fail(message: string): never {
  throw new Error(`entry.png rejected: ${message}`);
}

function main(): void {
  const folder = dirname(fileURLToPath(import.meta.url));
  const source = join(folder, "entry.png");
  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  const bytes = readFileSync(source);

  if (bytes.length > BYTE_CAP) {
    fail(`is ${bytes.length} bytes, over the 1 MiB cap`);
  }
  if (bytes.length < 33 || bytes.subarray(0, 8).toString("hex") !== PNG_MAGIC) {
    fail("does not start with the PNG signature");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("has no IHDR chunk");
  }
  const wide = bytes.readUInt32BE(16);
  const tall = bytes.readUInt32BE(20);
  if (wide !== PIXEL_CAP || tall !== PIXEL_CAP) {
    fail(`is ${wide}x${tall}, expected exactly 1024x1024`);
  }
  if (bytes.indexOf(Buffer.from("IDAT")) < 0) {
    fail("has no IDAT chunk (no image data)");
  }
  const tail = bytes.lastIndexOf(Buffer.from("IEND"));
  if (tail < 0 || tail + 8 !== bytes.length) {
    fail("does not end with a complete IEND chunk");
  }

  mkdirSync(targetDir, { recursive: true });
  copyFileSync(source, join(targetDir, "entry.png"));
}

main();
