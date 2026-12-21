// Golden Gems Draft Assistant - vanilla JS, no build step, fully isolated
// from the Forge PWA. Calls the Gemini REST API directly with a key stored
// in chrome.storage.local (never sent anywhere else). Drafts are written
// strictly from the pasted research dossier: every specific fact must carry
// its own source link from that dossier, or be marked [UNVERIFIED]. Nothing
// is invented to fill gaps.

const STORAGE_KEY = "golden_gems_gemini_api_key";

const MODELS_TO_TRY = [
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
  "gemini-flash-latest",
];

const apiKeyInput = document.getElementById("apiKey");
const saveKeyBtn = document.getElementById("saveKeyBtn");
const subjectInput = document.getElementById("subject");
const dossierInput = document.getElementById("dossier");
const generateBtn = document.getElementById("generateBtn");
const statusEl = document.getElementById("status");
const outputSection = document.getElementById("outputSection");
const outputEl = document.getElementById("output");
const downloadBtn = document.getElementById("downloadBtn");

function setStatus(state, message) {
  statusEl.dataset.state = state;
  statusEl.textContent = message;
}

function updateGenerateEnabled() {
  generateBtn.disabled = !(apiKeyInput.value.trim() && subjectInput.value.trim() && dossierInput.value.trim());
}

async function loadApiKey() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  if (stored[STORAGE_KEY]) {
    apiKeyInput.value = stored[STORAGE_KEY];
  }
  updateGenerateEnabled();
}

function prefillSubjectFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const subject = params.get("subject");
  if (subject) {
    subjectInput.value = subject;
  }
  updateGenerateEnabled();
}

saveKeyBtn.addEventListener("click", async () => {
  const key = apiKeyInput.value.trim();
  if (key) {
    await chrome.storage.local.set({ [STORAGE_KEY]: key });
  } else {
    await chrome.storage.local.remove(STORAGE_KEY);
  }
  updateGenerateEnabled();
});

[apiKeyInput, subjectInput, dossierInput].forEach((el) => {
  el.addEventListener("input", updateGenerateEnabled);
});

function buildSystemInstruction() {
  return `You are drafting a rough Golden Gems style research piece for Abel Arroyo, an independent journalist. This is a SOURCED DRAFT for fact checking, not a finished publish ready piece, so unlike a normal Golden Gems piece it must keep a visible source link next to every specific fact.

NON NEGOTIABLE SOURCING RULE: You have no web access and must not rely on prior knowledge for any specific fact. Use ONLY the supplied dossier text as your source of truth. Every specific fact in the draft, meaning every name, date, number, quote, or dollar amount, must be immediately followed by its exact source link from the dossier in parentheses, for example (https://example.com/article). If you want to include a specific fact that you cannot trace to an explicit link in the supplied dossier text, you must either leave it out entirely or write it followed by the exact tag [UNVERIFIED] instead of a link. Never invent a source link. Never attach a link to a fact unless that exact link in the dossier genuinely supports that exact fact. Never invent a quote, a name, a date, or a dollar amount that does not appear in the supplied dossier, even to fill out the structure below. A shorter honest draft is correct. A longer draft that invents even one specific is a failure regardless of how well written it is.

VOICE: Sentences average 5 to 15 words. Concrete specifics over abstraction. Attitude over neutrality, no reverence for the subject. Front load the drama in every section. Build pressure across each section without circling back to restate an earlier point. Every paragraph adds new information. Never repeat a person, quote, fact, or figure that was already used with weight earlier in the piece.

FORMAT: No em dashes. No semicolons. No contractions except inside a direct quote. No bullets, bold, italics, or markdown symbols such as asterisks or pound signs in the prose itself, since this is pasted as plain text. Keep commas light and restructure comma heavy or list like sentences into short separate sentences instead. The only colon permitted in the prose is the one in the title, between the name and the consequence. This rule does not apply to the source links themselves, since a URL's own colon and slashes are not prose punctuation.

TITLE: ALL CAPS NAME, colon, then a punchy consequence of 8 to 12 words that leads with the reveal itself so no prior knowledge is needed to feel curious.

SUBTITLE: one short punchy sentence stating the cost or the suppressed truth. Never a question. Never a call to action.

OPENING HOOK: two short unlabeled paragraphs. The first paragraph is the scene, and its first sentence combines a physical object, a specific number, and a human body, each sourced. The second paragraph says why it matters now.

STRUCTURE: exactly five headers in this exact order, as plain text, no other headers and no subheadings: THE ORIGIN STORY, THE TURNING POINT, THE BODY OF WORK, THE TRAGEDY, THE LEGACY AND THE VAULT.

CLOSING: one unlabeled paragraph after the last section. It always ends on exactly one sharp question as its final sentence. Never stack more than one question. The closing must add a genuinely new angle, not restate the hook or reuse an earlier fact as a callback.

LENGTH: write as much as the supplied dossier genuinely supports in real sourced detail. Do not pad with repetition or invented specifics to reach any particular length. A shorter accurate draft is always correct over a longer one that invents material to get longer.

ABOUT THE AUTHOR: end with the label ABOUT THE AUTHOR on its own line followed by exactly this text with no changes:

Abel Arroyo is an independent journalist in New York and the writer behind Golden Gems. He investigates the gap between familiar stories and the documented record. Golden Gems has no sponsors and answers only to its readers. If this story taught you something new, help fund the research behind the next investigation at https://buymeacoffee.com/dathaze20j

SOURCES SECTION: after the About the Author block, add a line that says exactly SOURCES on its own line, then list every unique source link you actually cited anywhere in the draft, one per line, with no duplicates and no links that were not actually used in the draft. Do not list a source next to anything you marked [UNVERIFIED].

Do not output anything after the sources list.`;
}

function buildUserMessage(subject, dossier) {
  return `SUBJECT: ${subject}

DOSSIER (the only source of truth, already contains real links; cite only from here):
${dossier}

Write the sourced Golden Gems rough draft now, following every rule above exactly.`;
}

async function callGemini(apiKey, model, systemInstruction, userMessage) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: userMessage }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] },
      generationConfig: { temperature: 0.7 },
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.error?.message || `HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }
  return text;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60) || "draft";
}

function triggerDownload(subject, content) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(subject)}-golden-gems-draft.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function handleGenerate() {
  const apiKey = apiKeyInput.value.trim();
  const subject = subjectInput.value.trim();
  const dossier = dossierInput.value.trim();
  if (!apiKey || !subject || !dossier) return;

  generateBtn.disabled = true;
  outputSection.hidden = true;
  downloadBtn.disabled = true;
  setStatus("generating", "Generating...");

  const systemInstruction = buildSystemInstruction();
  const userMessage = buildUserMessage(subject, dossier);

  let draft = null;
  let lastError = null;

  for (const model of MODELS_TO_TRY) {
    try {
      setStatus("generating", `Generating (${model})...`);
      draft = await callGemini(apiKey, model, systemInstruction, userMessage);
      break;
    } catch (err) {
      lastError = err;
      // An invalid key fails identically on every model - stop immediately
      // instead of burning two more requests to confirm the same failure.
      if (err.status === 400 || err.status === 403) break;
    }
  }

  if (!draft) {
    const reason = lastError ? lastError.message : "Unknown error.";
    setStatus("error", `Could not generate a draft: ${reason}`);
    generateBtn.disabled = false;
    return;
  }

  outputEl.value = draft;
  outputSection.hidden = false;
  downloadBtn.disabled = false;
  generateBtn.disabled = false;
  setStatus("done", "DONE");
}

downloadBtn.addEventListener("click", () => {
  const subject = subjectInput.value.trim() || "draft";
  triggerDownload(subject, outputEl.value);
});

generateBtn.addEventListener("click", handleGenerate);

loadApiKey();
prefillSubjectFromUrl();
