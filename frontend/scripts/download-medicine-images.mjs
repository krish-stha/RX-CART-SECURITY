// Downloads openly-licensed medicine photos from Wikimedia Commons into
// frontend/public/medicines/. Run once from the frontend folder:
//
//   node scripts/download-medicine-images.mjs
//
// Images are served locally at /medicines/<slug>.jpg. The catalog falls back
// to a designed tile for any medicine without a photo, so it's fine that not
// every drug is covered here. Licenses + credits are in ATTRIBUTIONS.md.

import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "public", "medicines");

// slug (matches seed) -> exact Wikimedia Commons file name
const FILES = {
  "paracetamol-500-mg": "Paracetamol_acetaminophen_500_mg_pills.jpg",
  "ibuprofen-400-mg": "Ibuprofen_tablets_in_palm_of_hand.jpg",
  "amoxicillin-500-mg": "Medication_amoxycillin_capsule.JPG",
  "salbutamol-inhaler-100-mcg": "Cipla_inhaler.jpg",
};

const filePathUrl = (name) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
    name
  )}?width=800`;

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  for (const [slug, file] of Object.entries(FILES)) {
    const url = filePathUrl(file);
    process.stdout.write(`Downloading ${slug} ... `);
    try {
      const res = await fetch(url, {
        headers: {
          // Wikimedia asks for a descriptive UA on programmatic access
          "User-Agent": "RxCart-Coursework/1.0 (educational project)",
        },
        redirect: "follow",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await writeFile(join(OUT_DIR, `${slug}.jpg`), buf);
      console.log(`ok (${(buf.length / 1024).toFixed(0)} KB)`);
    } catch (err) {
      console.log(`FAILED (${err.message})  tile fallback will be used`);
    }
  }

  console.log("\nDone. Images saved to public/medicines/");
}

main();
