// ai-generator.js — AI Content Generator using Claude API.
// Adds a "✨ AI" button to every text/textarea field in page-editor and block-builder.
// Renders a side panel with prompt context + streaming output.

const ANTHROPIC_API = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

// ── System prompt shared across all generators ──────────────────────────────
const SYSTEM_PROMPT = `You are a professional copywriter for PMI Investment S.A.C., a Peruvian consulting firm specializing in mining investment, agroindustry, and financial advisory for SMEs (MiPyMEs).

Your writing style is:
- Professional yet accessible
- Investment-focused with clear value propositions
- Trilingual awareness (content may be used in ES/EN/DE markets)
- Sector-specific: mining (gold, copper, silver), agroindustry (cacao, quinoa), financial structuring
- Concise and impactful — no filler words

Always respond ONLY with the requested content, no preamble or explanation.`;

// ── Context prompts per field key ────────────────────────────────────────────
const FIELD_PROMPTS = {
  title:       "Write a compelling page title (max 60 chars) for: ",
  heading:     "Write a powerful section heading (max 70 chars) for: ",
  subheading:  "Write a supporting subheading (max 120 chars) for: ",
  description: "Write an SEO-optimized meta description (max 160 chars) for: ",
  intro:       "Write a compelling 2-3 sentence introduction for: ",
  body:        "Write 2-3 informative paragraphs for: ",
  ctaLabel:    "Write a short action-oriented CTA button label (max 30 chars) for: ",
  quote:       "Write a believable investor testimonial quote (2-3 sentences) for: ",
  text:        "Write a concise feature description (1-2 sentences) for: ",
  caption:     "Write a brief table caption for: ",
};

// ── Main: attach AI button to a field wrapper ────────────────────────────────

/**
 * Wraps a field element to add an AI generation button.
 * @param {HTMLElement} fieldWrap   — the .cms-field div
 * @param {string}      fieldKey    — e.g. "title", "heading", "body"
 * @param {string}      pageContext — title/slug of the page for context
 * @param {Function}    onInsert    — called with generated text to insert
 * @returns {HTMLElement} the same fieldWrap (mutated)
 */
export function attachAIButton(fieldWrap, fieldKey, pageContext, onInsert) {
  const label = fieldWrap.querySelector("label");
  if (!label) return fieldWrap;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ai-gen-btn";
  btn.title = "Generate with AI";
  btn.innerHTML = '<i class="fa fa-magic"></i> AI';
  btn.onclick = (e) => {
    e.stopPropagation();
    openAIPanel(fieldKey, pageContext, onInsert);
  };

  // Inject button next to label
  label.style.display = "flex";
  label.style.justifyContent = "space-between";
  label.style.alignItems = "center";
  label.appendChild(btn);

  return fieldWrap;
}

// ── AI Panel ─────────────────────────────────────────────────────────────────

function openAIPanel(fieldKey, pageContext, onInsert) {
  // Remove any existing panel
  document.getElementById("ai-panel")?.remove();

  const panel = document.createElement("div");
  panel.id = "ai-panel";
  panel.className = "ai-panel";
  panel.innerHTML = `
    <div class="ai-panel-header">
      <span><i class="fa fa-magic"></i> AI Content Generator</span>
      <button class="cms-btn cms-btn-ghost ai-panel-close" id="ai-panel-close">✕</button>
    </div>
    <div class="ai-panel-body">
      <div class="cms-field">
        <label>What is this content about?</label>
        <textarea id="ai-context" rows="3" placeholder="e.g. Gold processing plant in Chaparra, Arequipa — 250 TPD capacity, IRR 28%, targeting Swiss investors">${pageContext || ""}</textarea>
      </div>
      <div class="cms-field">
        <label>Tone</label>
        <select id="ai-tone">
          <option value="professional">Professional / Investor</option>
          <option value="technical">Technical / Detailed</option>
          <option value="persuasive">Persuasive / Marketing</option>
          <option value="neutral">Neutral / Informative</option>
        </select>
      </div>
      <div class="cms-field">
        <label>Language</label>
        <select id="ai-lang">
          <option value="English">English</option>
          <option value="Spanish">Spanish</option>
          <option value="German">German</option>
        </select>
      </div>
      <div id="ai-output-wrap" style="display:none;">
        <div class="cms-field">
          <label>Generated content</label>
          <textarea id="ai-output" rows="5" style="font-size:.85rem;"></textarea>
        </div>
        <div style="display:flex;gap:.5rem;margin-bottom:.75rem;">
          <button class="cms-btn cms-btn-primary" id="ai-insert-btn"><i class="fa fa-check"></i> Insert</button>
          <button class="cms-btn" id="ai-regen-btn"><i class="fa fa-refresh"></i> Regenerate</button>
          <button class="cms-btn cms-btn-ghost" id="ai-copy-btn"><i class="fa fa-copy"></i> Copy</button>
        </div>
      </div>
      <div id="ai-status" class="ai-status" style="display:none;"></div>
      <button class="cms-btn cms-btn-primary" id="ai-generate-btn" style="width:100%;">
        <i class="fa fa-magic"></i> Generate
      </button>
    </div>
  `;

  document.body.appendChild(panel);

  // Close
  document.getElementById("ai-panel-close").onclick = () => panel.remove();

  // Generate
  document.getElementById("ai-generate-btn").onclick = () => generate(fieldKey, onInsert, panel);
  document.getElementById("ai-regen-btn")?.addEventListener("click", () => generate(fieldKey, onInsert, panel));

  // Insert
  document.getElementById("ai-insert-btn")?.addEventListener("click", () => {
    const text = document.getElementById("ai-output")?.value || "";
    if (text) { onInsert(text); panel.remove(); }
  });

  // Copy
  document.getElementById("ai-copy-btn")?.addEventListener("click", () => {
    const text = document.getElementById("ai-output")?.value || "";
    navigator.clipboard.writeText(text).then(() => {
      const btn = document.getElementById("ai-copy-btn");
      if (btn) { btn.innerHTML = '<i class="fa fa-check"></i> Copied!'; setTimeout(() => { btn.innerHTML = '<i class="fa fa-copy"></i> Copy'; }, 1500); }
    });
  });

  // Focus context
  setTimeout(() => document.getElementById("ai-context")?.focus(), 50);
}

async function generate(fieldKey, onInsert, panel) {
  const context   = document.getElementById("ai-context")?.value?.trim() || "PMI Investment opportunity";
  const tone      = document.getElementById("ai-tone")?.value || "professional";
  const lang      = document.getElementById("ai-lang")?.value || "English";
  const genBtn    = document.getElementById("ai-generate-btn");
  const status    = document.getElementById("ai-status");
  const outputWrap = document.getElementById("ai-output-wrap");
  const output    = document.getElementById("ai-output");

  const basePrompt = FIELD_PROMPTS[fieldKey] || `Write content for the "${fieldKey}" field for: `;
  const userPrompt = `${basePrompt}${context}

Tone: ${tone}
Language: ${lang}
Field: ${fieldKey}`;

  genBtn.disabled = true;
  genBtn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Generating…';
  status.style.display = "block";
  status.textContent = "Calling Claude API…";
  outputWrap.style.display = "none";
  if (output) output.value = "";

  try {
    const res = await fetch(ANTHROPIC_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    const data = await res.json();
    const text = data?.content?.[0]?.text || "";

    if (!text) throw new Error(data?.error?.message || "No content returned");

    outputWrap.style.display = "block";
    if (output) output.value = text;
    status.style.display = "none";

  } catch (err) {
    status.textContent = "Error: " + err.message;
    status.style.color = "#dc2626";
  } finally {
    genBtn.disabled = false;
    genBtn.innerHTML = '<i class="fa fa-magic"></i> Generate';
  }
}

// ── Batch: apply AI buttons to all fields in a container ────────────────────

export function applyAIButtons(container, pageContext) {
  const textKeys = ["title","heading","subheading","description","intro","body","ctaLabel","quote","text","caption","primaryLabel","secondaryLabel"];
  for (const field of container.querySelectorAll(".cms-field")) {
    const label = field.querySelector("label");
    if (!label) continue;
    const input = field.querySelector("input[type=text], textarea");
    if (!input) continue;
    // Infer field key from label text
    const key = label.textContent.trim().toLowerCase().replace(/\s+/g, "_");
    const matchedKey = textKeys.find(k => label.textContent.toLowerCase().includes(k.toLowerCase())) || key;
    attachAIButton(field, matchedKey, pageContext, (text) => {
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
}
