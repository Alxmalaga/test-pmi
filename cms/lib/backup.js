const fs = require("fs");
const path = require("path");

function snapshot(rootDir, filesAbs) {
  if (!filesAbs || filesAbs.length === 0) return null;
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = path.join(rootDir, "backups", ts);
  fs.mkdirSync(dir, { recursive: true });
  for (const abs of filesAbs) {
    if (!fs.existsSync(abs)) continue;
    const rel = path.relative(rootDir, abs);
    const dest = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(abs, dest);
  }
  return dir;
}

module.exports = { snapshot };
