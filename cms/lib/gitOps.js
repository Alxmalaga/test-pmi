const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

function isRepo(rootDir) {
  return fs.existsSync(path.join(rootDir, ".git"));
}

function git(rootDir, args) {
  return execFileSync("git", args, { cwd: rootDir, encoding: "utf8" });
}

function status(rootDir) {
  if (!isRepo(rootDir)) return { repo: false, dirty: [] };
  const out = git(rootDir, ["status", "--porcelain"]);
  const dirty = out
    .split("\n")
    .filter(Boolean)
    .map((l) => ({ code: l.slice(0, 2), file: l.slice(3) }));
  return { repo: true, dirty };
}

function commit(rootDir, files, message, { dry = false } = {}) {
  if (!isRepo(rootDir)) {
    return { ok: false, reason: "not a git repo; run `git init` first", files, message };
  }
  if (dry) return { ok: true, dry: true, files, message };
  git(rootDir, ["add", "--", ...files]);
  git(rootDir, ["commit", "-m", message]);
  return { ok: true, files, message };
}

module.exports = { isRepo, status, commit };
