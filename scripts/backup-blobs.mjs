import { list } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) throw new Error("Missing BLOB_READ_WRITE_TOKEN");

const root = path.resolve("backup-output/blob");
await mkdir(root, { recursive: true });

let cursor;
let total = 0;
do {
  const page = await list({ token, limit: 1000, cursor });
  for (const blob of page.blobs) {
    const pathname = blob.pathname.replace(/^\/+/, "");
    const destination = path.resolve(root, pathname);
    if (!destination.startsWith(root + path.sep)) {
      throw new Error(`Unsafe blob pathname: ${blob.pathname}`);
    }
    await mkdir(path.dirname(destination), { recursive: true });
    const response = await fetch(blob.downloadUrl);
    if (!response.ok) throw new Error(`Blob download failed (${response.status}): ${pathname}`);
    await writeFile(destination, Buffer.from(await response.arrayBuffer()));
    total += 1;
  }
  cursor = page.hasMore ? page.cursor : undefined;
} while (cursor);

await writeFile(
  path.resolve("backup-output/blob-manifest.json"),
  JSON.stringify({ createdAt: new Date().toISOString(), files: total }, null, 2),
);
console.log(`Backed up ${total} Blob files.`);
