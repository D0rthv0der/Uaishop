const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const UA =
  "UaiShopTFC/1.0 (academic Commons reuse for UaiShop demo listings; uaishop.net.br)";
const OUT_DIR = path.join(__dirname, "..", "data", "seed-listings");

const MODELS = [
  ["Case IH", "Puma 185"],
  ["Claas", "Arion 650"],
  ["Claas", "Axion 850"],
  ["Claas", "Xerion 5000"],
  ["Deutz-Fahr", "5090.4"],
  ["Deutz-Fahr", "6140.4"],
  ["Deutz-Fahr", "7250 TTV"],
  ["Fendt", "209 Vario"],
  ["Fendt", "516 Vario"],
  ["Fendt", "724 Vario"],
  ["Fendt", "728 Vario"],
  ["Fendt", "933 Vario"],
  ["Fendt", "942 Vario"],
  ["John Deere", "5075E"],
  ["John Deere", "8R 310"],
  ["John Deere", "8R 410"],
  ["Massey Ferguson", "4707"],
  ["Massey Ferguson", "4709"],
  ["Massey Ferguson", "6713"],
  ["Massey Ferguson", "7720"],
  ["New Holland", "T6.145"],
  ["New Holland", "T7.245"],
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function compact(value) {
  return normalize(value).replace(/\s+/g, "");
}

function brandHints(marca) {
  switch (marca) {
    case "John Deere":
      return ["john deere", "deere"];
    case "Case IH":
      return ["case ih", "caseih", "case", "puma"];
    case "Deutz-Fahr":
      return ["deutz fahr", "deutzfahr", "deutz"];
    case "Massey Ferguson":
      return ["massey ferguson", "masseyferguson", "massey", "mf"];
    case "New Holland":
      return ["new holland", "newholland"];
    default:
      return [normalize(marca)];
  }
}

function isRelevant(title, marca, modelo) {
  const t = normalize(title);
  const c = compact(title);
  const brandOk = brandHints(marca).some(
    (hint) => t.includes(hint) || c.includes(hint.replace(/\s+/g, ""))
  );
  const modelNorm = normalize(modelo);
  const modelCompact = compact(modelo);
  const modelOk =
    t.includes(modelNorm) ||
    c.includes(modelCompact) ||
    modelNorm
      .split(" ")
      .filter((token) => token.length >= 2)
      .every((token) => t.includes(token) || c.includes(token.replace(/\./g, "")));
  return brandOk && modelOk;
}

function slugify(marca, modelo) {
  return `${marca}-${modelo}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function commons(params) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("format", "json");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch(url, { headers: { "User-Agent": UA } });
    if (response.status === 429) {
      const wait = Number(response.headers.get("retry-after") || 10) * 1000;
      process.stderr.write(`429, aguardando ${wait}ms...\n`);
      await sleep(wait);
      continue;
    }
    if (!response.ok) throw new Error(`Commons ${response.status}`);
    return response.json();
  }
  throw new Error("Commons 429 persistente");
}

async function searchFiles(query) {
  const data = await commons({
    action: "query",
    list: "search",
    srsearch: query,
    srnamespace: 6,
    srlimit: 20,
  });
  return data.query?.search ?? [];
}

async function fileInfo(title) {
  const data = await commons({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata|size",
    iiurlwidth: 1600,
  });
  const page = Object.values(data.query?.pages ?? {})[0];
  return page?.imageinfo?.[0] ?? null;
}

async function downloadBuffer(fileUrl) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(fileUrl, { headers: { "User-Agent": UA } });
    if (response.status === 429) {
      await sleep(Number(response.headers.get("retry-after") || 10) * 1000);
      continue;
    }
    if (!response.ok) throw new Error(`Download ${response.status} ${fileUrl}`);
    return Buffer.from(await response.arrayBuffer());
  }
  throw new Error(`Download 429 ${fileUrl}`);
}

function metaText(info, key) {
  const value = info.extmetadata?.[key]?.value;
  if (!value) return "";
  return String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function collectModel(marca, modelo) {
  const hits = await searchFiles(`${marca} ${modelo}`);
  await sleep(1200);
  const titles = hits
    .map((hit) => hit.title)
    .filter((title) => isRelevant(title, marca, modelo));

  const picked = [];
  const hashes = new Set();

  for (const title of titles) {
    if (picked.length >= 2) break;
    const info = await fileInfo(title);
    await sleep(1200);
    if (!info) continue;
    const mime = String(info.mime || "");
    if (!mime.startsWith("image/") || mime.includes("svg")) continue;
    const fileUrl = info.thumburl || info.url;
    if (!fileUrl) continue;
    const buffer = await downloadBuffer(fileUrl);
    await sleep(400);
    if (buffer.length < 8000) continue;
    const hash = crypto.createHash("sha256").update(buffer).digest("hex");
    if (hashes.has(hash)) continue;
    hashes.add(hash);
    picked.push({
      title,
      buffer,
      hash,
      ext: mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg",
      artist: metaText(info, "Artist") || "autor não identificado",
      license: metaText(info, "LicenseShortName") || "licença Wikimedia",
    });
  }

  return picked;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const catalog = [];

  for (const [marca, modelo] of MODELS) {
    process.stderr.write(`${marca} ${modelo}...\n`);
    try {
      const photos = await collectModel(marca, modelo);
      if (photos.length < 2) {
        process.stderr.write(`  pulado (${photos.length} foto(s))\n`);
        continue;
      }
      const slug = slugify(marca, modelo);
      const files = photos.map((photo, index) => {
        const name = `${slug}-${index + 1}.${photo.ext}`;
        fs.writeFileSync(path.join(OUT_DIR, name), photo.buffer);
        return {
          name,
          hash: photo.hash,
          title: photo.title,
          artist: photo.artist,
          license: photo.license,
        };
      });
      catalog.push({ marca, modelo, slug, files });
      process.stderr.write(`  ok (${files.map((file) => file.name).join(", ")})\n`);
    } catch (error) {
      process.stderr.write(`  erro: ${error.message}\n`);
    }
  }

  fs.writeFileSync(
    path.join(OUT_DIR, "catalog.json"),
    JSON.stringify(catalog, null, 2)
  );
  process.stderr.write(`\nProntos: ${catalog.length} modelos\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
