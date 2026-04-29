const fs = require("fs");
const path = require("path");
const { createTwoFilesPatch } = require("diff");
const crypto = require("crypto");
const { serialize } = require("./contentStore");

const tokens = new Map(); // token -> { expiresAt, files: [{abs, nextContent}] }
const TTL_MS = 60_000;

function makeToken() {
  return crypto.randomBytes(16).toString("hex");
}

function gcTokens() {
  const now = Date.now();
  for (const [k, v] of tokens.entries()) {
    if (v.expiresAt < now) tokens.delete(k);
  }
}

function buildDiff(rootDir, files) {
  // files: [{abs, nextContent}]
  gcTokens();
  const changes = files.map((f) => {
    const rel = path.relative(rootDir, f.abs).replace(/\\/g, "/");
    const before = fs.existsSync(f.abs) ? fs.readFileSync(f.abs, "utf8") : "";
    const after = f.nextContent;
    const unifiedDiff = createTwoFilesPatch(rel, rel, before, after, "", "", {
      context: 3,
    });
    return {
      file: rel,
      action: before === "" ? "create" : after === "" ? "delete" : "modify",
      before,
      after,
      unifiedDiff,
    };
  });
  const token = makeToken();
  tokens.set(token, {
    expiresAt: Date.now() + TTL_MS,
    files,
  });
  return { token, changes };
}

function consumeToken(token) {
  gcTokens();
  const entry = tokens.get(token);
  if (!entry) return null;
  tokens.delete(token);
  return entry;
}

module.exports = { buildDiff, consumeToken, serialize };
