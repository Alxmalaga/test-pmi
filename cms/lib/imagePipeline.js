const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

async function optimize(absFile) {
  const ext = path.extname(absFile).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) return null;

  const buf = fs.readFileSync(absFile);
  const img = sharp(buf);
  const meta = await img.metadata();
  const maxSide = 1920;
  const needsResize =
    (meta.width || 0) > maxSide || (meta.height || 0) > maxSide;

  // Rewrite the original (possibly resized) in place
  if (needsResize) {
    const resized = await sharp(buf).resize({
      width: maxSide,
      height: maxSide,
      fit: "inside",
      withoutEnlargement: true,
    }).toBuffer();
    fs.writeFileSync(absFile, resized);
  }

  // Also write a .webp sibling for delivery
  const webpPath = absFile.replace(/\.[^.]+$/, "") + ".webp";
  await sharp(needsResize ? fs.readFileSync(absFile) : buf)
    .webp({ quality: 82 })
    .toFile(webpPath);

  return {
    resized: needsResize,
    webpCreated: webpPath,
  };
}

module.exports = { optimize };
