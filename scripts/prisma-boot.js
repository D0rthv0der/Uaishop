const { execSync } = require("child_process");

function run(command) {
  try {
    const out = execSync(command, { encoding: "utf8" });
    if (out) process.stdout.write(out);
    return null;
  } catch (error) {
    return `${error.stdout || ""}\n${error.stderr || ""}`;
  }
}

const first = run("npx prisma migrate deploy");
if (!first) process.exit(0);

if (!first.includes("P3005")) {
  process.stderr.write(first);
  process.exit(1);
}

const baseline = run("npx prisma migrate resolve --applied 20260609000000_init");
if (baseline) {
  process.stderr.write(baseline);
  process.exit(1);
}

const second = run("npx prisma migrate deploy");
if (second) {
  process.stderr.write(second);
  process.exit(1);
}
