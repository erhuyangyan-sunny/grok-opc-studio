/**
 * Minimal zero-dependency xAI Grok API client using native fetch (Node 18+ / browsers).
 */

export const DEFAULT_BASE_URL = "https://api.x.ai/v1";
export const DEFAULT_MODEL = "grok-3";

/**
 * Call the xAI Grok chat completions endpoint.
 */
export async function callGrok({
  messages,
  apiKey = process.env.XAI_API_KEY,
  model = process.env.XAI_MODEL || DEFAULT_MODEL,
  baseUrl = process.env.XAI_BASE_URL || DEFAULT_BASE_URL,
  temperature = 0.6,
  timeoutMs = 30000,
  fetchImpl = globalThis.fetch,
} = {}) {
  const key = String(apiKey || "").trim();
  if (!key) {
    throw new Error(
      "Missing XAI_API_KEY. Pass an API key, set XAI_API_KEY in your environment, or run with --demo."
    );
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("messages must be a non-empty array.");
  }
  if (typeof fetchImpl !== "function") {
    throw new Error("No fetch implementation available (requires Node 18+).");
  }

  const endpoint = `${String(baseUrl).replace(/\/+$/, "")}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err && err.name === "AbortError") {
      throw new Error(`Grok API request timed out after ${timeoutMs}ms.`);
    }
    throw new Error(`Failed to reach Grok API at ${endpoint}: ${err?.message || err}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let detail = "";
    try {
      const text = await response.text();
      detail = text ? `: ${text.slice(0, 400)}` : "";
    } catch {
      detail = "";
    }
    throw new Error(`Grok API error (HTTP ${response.status})${detail}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Grok API returned an empty or unexpected response format.");
  }

  return {
    content: content.trim(),
    model: data.model || model,
    usage: data.usage || null,
  };
}

/**
 * Deterministic offline demo responses so CLI --demo and static web demo work with zero API key.
 */
export function getDemoResponse(mode, input = "") {
  const cleanInput = String(input || "").trim() || "Why solo builders burn out using AI";

  if (mode === "critique") {
    return [
      `> [DEMO MODE — No XAI_API_KEY used. Plug in your key to run live on Grok.]`,
      ``,
      `### 1. 4-Dimension Scorecard (Topic: "${cleanInput}")`,
      ``,
      `| Dimension | Score | Blunt Editor Verdict |`,
      `| :--- | :---: | :--- |`,
      `| **Pain-Point Reality** | 4/5 | Solo builders genuinely lose evenings babysitting AI drafts instead of shipping. |`,
      `| **Contrarian Edge** | 2/5 | "AI causes burnout" sounds like every second newsletter post. Too soft as framed. |`,
      `| **Author Irreplaceability** | 2/5 | Remove your name and any AI creator could publish this exact post. |`,
      `| **Distribution / Conversion Hook** | 3/5 | People bookmark burnout talk, but rarely reply unless you show a concrete fix. |`,
      ``,
      `**Verdict: [Reposition]** — Real pain, generic framing. Sharpen the scene and attach proof before writing.`,
      ``,
      `### 2. 2 Fatal Flaws`,
      `1. **Macro framing kills curiosity.** Readers do not care about "AI burnout" in the abstract. They care about opening 6 tabs, re-explaining context to a model for the 5th time, and still rewriting the whole draft manually.`,
      `2. **No visible cost or trade-off.** Without a real time comparison (e.g., "spent 90 minutes prompting vs. 12 minutes using one reusable spec"), the post reads like opinion instead of field notes.`,
      ``,
      `### 3. 3 Sharper Angles`,
      `1. **Pain-Point Direct** — *"I stopped collecting AI prompts the night I rewrote the same draft 4 times"*`,
      `   Opening: "Cursor blinking on line 1, three prompt templates open, and zero publishable paragraphs."`,
      `2. **Contrarian Take** — *"Your AI workflow doesn't need more tools. It needs 1 context file and 20 banned words."*`,
      `   Opening: "Every new AI plugin promises speed, yet most solo builders spend 80% of their time feeding context."`,
      `3. **Personal-Story Hook** — *"How I cut my writing loop down to 20% workflow setup and 80% real judgment"*`,
      `   Opening: "Before I built my reusable Skill spec, I treated every new chat like onboarding a forgetful intern."`,
      ``,
      `### 4. 3 Anti-Hallucination Questions (Answer Before Drafting)`,
      `1. What exact task made you close your laptop frustrated in the last 14 days?`,
      `2. Which 3 AI-slop phrases annoy you most when you spot them in your own first drafts?`,
      `3. What one file, checklist, or script actually saved you time on your last shipped piece?`,
    ].join("\n");
  }

  if (mode === "rewrite") {
    return [
      `> [DEMO MODE — No XAI_API_KEY used. Plug in your key to run live on Grok.]`,
      ``,
      `### 1. Rewritten Draft`,
      ``,
      `Most solo builders do not have a prompt problem. They have a context-repeat problem.`,
      ``,
      `Every time you open a blank chat, you explain who you are, who reads your work, and which buzzwords make you cringe. Twenty minutes later, you still get a plastic draft you have to rewrite by hand.`,
      ``,
      `Keep it boring: write one short voice spec once, ban the clichés you hate, and run your rough topic through a blunt editor check *before* generating a full draft. Spend 20% of your time maintaining that rulebook and 80% making real decisions.`,
      ``,
      `[NEED FACT: insert one concrete before/after time spent or workflow example from your own recent draft.]`,
      ``,
      `### 2. 3 Key Edits Made`,
      `- Cut macro throat-clearing ("in today's fast-paced world", "delve", "seamless") and opened directly on the blank-chat bottleneck.`,
      `- Replaced abstract claims ("unlock full potential", "game-changer") with observable behavior (re-explaining context, rewriting drafts by hand).`,
      `- Shortened paragraphs to 1–3 sentences so readers can scan in under 15 seconds.`,
      ``,
      `### 3. Missing-Fact Questions`,
      `1. How many minutes did your last AI draft waste before you switched back to manual editing?`,
      `2. Which exact phrase did you delete first from that draft?`,
      `3. What concrete output shipped once you applied your rulebook?`,
    ].join("\n");
  }

  if (mode === "x-angle") {
    const shortTopic = cleanInput.slice(0, 72);
    return [
      `> [DEMO MODE — Free X account safe: every post below is strictly <= 280 chars.]`,
      ``,
      `### 3-Post Build-in-Public Mini-Thread`,
      ``,
      `**Post 1/3**`,
      `I turned my anti-AI-slop writing SOP into a zero-dep Node CLI & web tool built for the Grok API.`,
      ``,
      `Milestone: ${shortTopic}`,
      ``,
      `Instant ZH+EN cliché linting + blunt 4-dimension topic critique before you waste 2 hrs drafting.`,
      ``,
      `**Post 2/3**`,
      `Why build it?`,
      ``,
      `AI defaults to polite fluff ("delve", "game-changer", "empower"). My workflow splits energy 20/80:`,
      `- 20% maintaining reusable specs & rules`,
      `- 80% human judgment & real stories`,
      ``,
      `Grok handles the ruthless critique pass.`,
      ``,
      `**Post 3/3**`,
      `Repo is MIT-licensed, pure Node.js (zero npm deps), and works offline in --demo mode or live with XAI_API_KEY.`,
      ``,
      `Runs locally as a CLI or static web workbench. Feedback from other solo builders welcome.`,
      ``,
      `### Suggested Visual Attachment (Post 1)`,
      `Attach a crisp screenshot of the terminal running \`grok-opc lint\` or the dark web linter highlighting flagged ZH/EN clichés side by side.`,
      ``,
      `### Grok Live X-Search Prompts (Run Before Posting)`,
      `1. "Search recent X posts from solo founders complaining about AI-sounding drafts or prompt fatigue. List the 5 most repeated exact phrases they use."`,
      `2. "Find builders discussing CLI tools built on Grok API or Grok Build this week. What concrete features earn genuine replies instead of drive-by likes?"`,
    ].join("\n");
  }

  throw new Error(`Unsupported mode: ${mode}. Expected "critique", "rewrite", or "x-angle".`);
}
