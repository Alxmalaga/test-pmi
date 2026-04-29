#!/usr/bin/env node
// AST-based extractor: reads assets/main-Dl5LKzL3.js, writes one JSON per
// page to /content/<slug>.json, and emits a patched bundle that loads JSON
// at runtime instead of inline p(...) calls.
//
// --dry-run writes to /content.preview/ and /assets/main-Dl5LKzL3.js.preview
// so you can eyeball before committing.

const fs = require("fs");
const path = require("path");
const acorn = require("acorn");

const ROOT = path.resolve(__dirname, "..", "..");
const BUNDLE = path.join(ROOT, "assets", "main-Dl5LKzL3.js");
const DRY = process.argv.includes("--dry-run");
const CONTENT_DIR = path.join(ROOT, DRY ? "content.preview" : "content");
const PATCHED_BUNDLE = path.join(
  ROOT,
  "assets",
  DRY ? "main-Dl5LKzL3.js.preview" : "main-Dl5LKzL3.js"
);

const KEY_ORDER = [
  "theme",
  "title",
  "heroBg",
  "eyebrow",
  "intro",
  "description",
  "glanceTitle",
  "glance",
  "spotlight",
  "actions",
  "sections",
  "conversion",
  "cta",
  "finalCta",
];

function die(msg) {
  console.error("[extract] " + msg);
  process.exit(1);
}

function log(msg) {
  console.log("[extract] " + msg);
}

const src = fs.readFileSync(BUNDLE, "utf8");
const ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: "script" });

// Find helper definitions we need to know about
const helpers = {}; // name -> AST node
const factories = {}; // name -> { node, innerP } where innerP is the p(t, obj) call inside
for (const node of ast.body) {
  if (node.type === "FunctionDeclaration") {
    helpers[node.id.name] = node;
  }
}

// Identify factories: functions whose body starts with a call to `p(t, {...})`.
for (const [name, fn] of Object.entries(helpers)) {
  if (name === "p" || name === "d" || name === "a" || name === "g") continue;
  const firstStmt = fn.body.body[0];
  if (
    firstStmt &&
    firstStmt.type === "ExpressionStatement" &&
    firstStmt.expression.type === "CallExpression" &&
    firstStmt.expression.callee.type === "Identifier" &&
    firstStmt.expression.callee.name === "p"
  ) {
    factories[name] = {
      node: fn,
      innerP: firstStmt.expression,
      params: fn.params.map((p) => p.name),
    };
  }
}
log("factories detected: " + Object.keys(factories).join(", "));

// Evaluate an AST node as a JSON-shaped value, with helper substitution.
// `scope` is a map of identifier -> evaluated value (for factory parameter substitution).
function evalNode(node, scope) {
  if (!node) return undefined;
  switch (node.type) {
    case "Literal":
      return node.value;
    case "Identifier":
      if (scope && Object.prototype.hasOwnProperty.call(scope, node.name)) {
        return scope[node.name];
      }
      die("unresolved identifier: " + node.name);
      return undefined;
    case "UnaryExpression":
      // `!0` === true, `!1` === false
      if (node.operator === "!" && node.argument.type === "Literal") {
        return !node.argument.value;
      }
      die("unsupported unary: " + node.operator);
      return undefined;
    case "ArrayExpression":
      return node.elements.map((el) => evalNode(el, scope));
    case "ObjectExpression": {
      const out = {};
      for (const prop of node.properties) {
        const key =
          prop.key.type === "Identifier" ? prop.key.name : prop.key.value;
        out[key] = evalNode(prop.value, scope);
      }
      return out;
    }
    case "TemplateLiteral":
      return evalTemplate(node, scope);
    case "CallExpression":
      return evalCall(node, scope);
    default:
      die("unsupported node type in data: " + node.type);
      return undefined;
  }
}

// `${d("fa-x")} Label` → { icon: "fa-x", label: "Label" }
// More general patterns get stringified with markers.
function evalTemplate(node, scope) {
  // Check for the canonical eyebrow pattern: exactly [<empty or text>, ${d(...)}, text, ...]
  // quasis always has length expressions.length + 1.
  if (node.expressions.length === 1) {
    const expr = node.expressions[0];
    const pre = node.quasis[0].value.cooked;
    const post = node.quasis[1].value.cooked;
    if (
      expr.type === "CallExpression" &&
      expr.callee.type === "Identifier" &&
      expr.callee.name === "d" &&
      expr.arguments.length === 1 &&
      expr.arguments[0].type === "Literal" &&
      pre === ""
    ) {
      // `${d("fa-x")} Label`
      const icon = expr.arguments[0].value;
      const label = post.replace(/^\s+/, "");
      return { icon, label };
    }
  }
  // Two-expression pattern seen in factories: `${d("fa-medal")} ${e}`
  if (node.expressions.length === 2) {
    const [e0, e1] = node.expressions;
    if (
      e0.type === "CallExpression" &&
      e0.callee.type === "Identifier" &&
      e0.callee.name === "d" &&
      e1.type === "Identifier"
    ) {
      const icon = e0.arguments[0].value;
      const labelVal = evalNode(e1, scope);
      return { icon, label: String(labelVal) };
    }
  }
  // Fallback: concat all parts as string, evaluating each expression.
  let out = node.quasis[0].value.cooked;
  for (let i = 0; i < node.expressions.length; i++) {
    const v = evalNode(node.expressions[i], scope);
    if (v && typeof v === "object" && "icon" in v && "label" in v) {
      out += `<i class="fas ${v.icon}"></i> ${v.label}`;
    } else {
      out += String(v);
    }
    out += node.quasis[i + 1].value.cooked;
  }
  return out;
}

function evalCall(node, scope) {
  if (node.callee.type !== "Identifier") {
    die("unsupported call callee");
  }
  const name = node.callee.name;
  const args = node.arguments.map((a) => evalNode(a, scope));
  if (name === "d") return `<i class="fas ${args[0]}"></i>`;
  if (name === "a") {
    const obj = { label: args[0], href: args[1], secondary: args[2] || false };
    return obj;
  }
  if (name === "g") {
    return {
      title: args[0],
      text: args[1],
      href: args[2],
      linkLabel: "Explore",
    };
  }
  die("unknown helper call: " + name);
  return undefined;
}

// Inline a factory invocation. Returns { slug, data } describing the
// registration that would be made by the factory at runtime.
function unrollFactory(callNode) {
  const fname = callNode.callee.name;
  const fac = factories[fname];
  if (!fac) die("not a factory: " + fname);
  const argVals = callNode.arguments.map((a) => evalNode(a, null));
  const scope = {};
  fac.params.forEach((p, i) => (scope[p] = argVals[i]));
  const slug = scope[fac.params[0]];
  // Evaluate the inner p(t, {...}) call — its 2nd argument is the data object.
  const dataNode = fac.innerP.arguments[1];
  const data = evalNode(dataNode, scope);
  return { slug, data };
}

// Walk top-level expression statements.
const registrations = {}; // slug -> data
let firstRegIdx = null;
let lastRegIdx = null;
for (let i = 0; i < ast.body.length; i++) {
  const stmt = ast.body[i];
  if (stmt.type !== "ExpressionStatement") continue;
  if (stmt.expression.type !== "CallExpression") continue;
  const call = stmt.expression;
  if (call.callee.type !== "Identifier") continue;
  const name = call.callee.name;
  if (name === "p") {
    const slug = evalNode(call.arguments[0], null);
    const data = evalNode(call.arguments[1], null);
    if (registrations[slug]) die("duplicate slug: " + slug);
    registrations[slug] = data;
    if (firstRegIdx === null) firstRegIdx = i;
    lastRegIdx = i;
  } else if (factories[name]) {
    const { slug, data } = unrollFactory(call);
    if (registrations[slug]) die("duplicate slug: " + slug);
    registrations[slug] = data;
    if (firstRegIdx === null) firstRegIdx = i;
    lastRegIdx = i;
  }
}

log(`extracted ${Object.keys(registrations).length} registrations`);

// Sort object keys: known keys first (KEY_ORDER), then unknowns alphabetically.
function orderKeys(obj) {
  if (Array.isArray(obj)) return obj.map(orderKeys);
  if (!obj || typeof obj !== "object") return obj;
  const ordered = {};
  const seen = new Set();
  for (const k of KEY_ORDER) {
    if (k in obj) {
      ordered[k] = orderKeys(obj[k]);
      seen.add(k);
    }
  }
  const rest = Object.keys(obj)
    .filter((k) => !seen.has(k))
    .sort();
  for (const k of rest) ordered[k] = orderKeys(obj[k]);
  return ordered;
}

// Write JSON files
if (!fs.existsSync(CONTENT_DIR)) fs.mkdirSync(CONTENT_DIR, { recursive: true });
for (const [slug, data] of Object.entries(registrations)) {
  const ordered = orderKeys(data);
  const file = path.join(CONTENT_DIR, slug + ".json");
  fs.writeFileSync(file, JSON.stringify(ordered, null, 2) + "\n", "utf8");
}
log(`wrote ${Object.keys(registrations).length} JSON files to ${CONTENT_DIR}`);

// Emit patched bundle: splice out registrations and factory definitions,
// inject rehydrate() + loadAndRender().
if (firstRegIdx === null || lastRegIdx === null) {
  log("no registrations found — bundle may already be patched. Skipping patch.");
  process.exit(0);
}
const firstStart = ast.body[firstRegIdx].start;
const lastEnd = ast.body[lastRegIdx].end;

// Also need to remove factory function declarations (A, L, O) that fall in that range.
// They do — A is at 688, L at 1129, O at 1425, all within [firstStart, lastEnd].

const REHYDRATE_AND_LOADER = `
function rehydrate(data) {
  // Convert {icon, label} markers back to "\${d('fa-x')} Label" strings.
  function walk(node) {
    if (Array.isArray(node)) return node.map(walk);
    if (!node || typeof node !== "object") return node;
    if (typeof node.icon === "string" && typeof node.label === "string" && Object.keys(node).length === 2) {
      return d(node.icon) + " " + node.label;
    }
    const out = {};
    for (const k of Object.keys(node)) out[k] = walk(node[k]);
    return out;
  }
  return walk(data);
}
async function loadAndRender() {
  const slug = document.body.dataset.contentPage;
  if (!slug) { if (typeof F === "function") F(); return; }
  try {
    const res = await fetch("/content/" + slug + ".json", { cache: "no-store" });
    if (!res.ok) { console.error("[CMS] missing content for slug:", slug); return; }
    const data = await res.json();
    p(slug, rehydrate(data));
  } catch (err) {
    console.error("[CMS] load failed for", slug, err);
    return;
  }
  if (typeof F === "function") F();
}
`;

// Find the dispatch block at the end. The original was:
//   document.readyState === "loading"
//     ? document.addEventListener("DOMContentLoaded", F)
//     : F();
// We need to locate this and replace F with loadAndRender.
const dispatchRe = /document\.readyState[\s\S]*?:\s*F\(\);?/;
const hasDispatch = dispatchRe.test(src);
if (!hasDispatch) die("could not locate DOMContentLoaded dispatch");

// Build the patched bundle:
// 1. Keep src[0..firstStart]
// 2. Insert REHYDRATE_AND_LOADER
// 3. Skip src[firstStart..lastEnd]
// 4. Keep src[lastEnd..end], with dispatch rewritten to use loadAndRender.
let patched =
  src.slice(0, firstStart) + REHYDRATE_AND_LOADER + "\n" + src.slice(lastEnd);
patched = patched.replace(
  /document\.readyState\s*===?\s*"loading"\s*\?\s*document\.addEventListener\("DOMContentLoaded",\s*F\)\s*:\s*F\(\);?/,
  `document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", loadAndRender) : loadAndRender();`
);

fs.writeFileSync(PATCHED_BUNDLE, patched, "utf8");
log(`wrote patched bundle to ${PATCHED_BUNDLE}`);
log(`original bundle: ${src.length} bytes, patched: ${patched.length} bytes`);
log("done" + (DRY ? " (dry-run)" : ""));
