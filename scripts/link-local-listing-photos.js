const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const seedDir = path.join(root, "data", "seed-listings");
const uploadDir = path.join(root, "data", "uploads");
const catalog = JSON.parse(fs.readFileSync(path.join(seedDir, "catalog.json"), "utf8"));

const hashToFile = new Map();
for (const item of catalog) {
  for (const file of item.files) {
    hashToFile.set(file.hash, path.join(seedDir, file.name));
  }
}

const csv = execFileSync(
  "docker",
  [
    "exec",
    "uaishop-db-local",
    "psql",
    "-U",
    "uaishop",
    "-d",
    "uaishop",
    "-A",
    "-t",
    "-F",
    "|",
    "-c",
    `SELECT content_hash, image_url FROM "TractorImage"`,
  ],
  { encoding: "utf8" }
);

fs.mkdirSync(uploadDir, { recursive: true });

let copied = 0;
let missing = 0;

for (const line of csv.trim().split(/\r?\n/)) {
  if (!line) continue;
  const pipe = line.indexOf("|");
  const hash = line.slice(0, pipe).trim();
  const imageUrl = line.slice(pipe + 1).trim();
  const fileName = imageUrl.replace(/^\/uploads\//, "");
  const source = hashToFile.get(hash);
  if (!source || !fs.existsSync(source)) {
    console.error(`Sem arquivo local para ${fileName} (${hash.slice(0, 8)}…)`);
    missing += 1;
    continue;
  }
  fs.copyFileSync(source, path.join(uploadDir, fileName));
  copied += 1;
}

console.log(`Copiadas: ${copied}. Sem arquivo: ${missing}.`);
