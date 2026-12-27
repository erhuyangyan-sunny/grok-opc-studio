/*
 * grok-opc-studio browser workbench.
 * Works BOTH via `grok-opc serve` AND as a 100% static site (GitHub Pages / Cloudflare Pages).
 * Optional XAI_API_KEY stays strictly in browser memory for the current session.
 */
(() => {
  "use strict";

  const ZH_RULES = [
    { phrase: "总而言之", category: "filler", severity: "high", penalty: 10, suggestion: "Delete it. Jump straight into your concrete judgment or next action." },
    { phrase: "综上所述", category: "filler", severity: "high", penalty: 10, suggestion: "Replace with the single takeaway the reader should remember." },
    { phrase: "赋能", category: "buzzword", severity: "high", penalty: 10, suggestion: "State the concrete action: what actually gets faster, cheaper, or simpler?" },
    { phrase: "抓手", category: "buzzword", severity: "high", penalty: 10, suggestion: "Name the exact lever, file, button, or workflow step." },
    { phrase: "闭环", category: "buzzword", severity: "high", penalty: 9, suggestion: "Show the start and end steps explicitly instead of saying 'closed loop'." },
    { phrase: "底层逻辑", category: "buzzword", severity: "high", penalty: 9, suggestion: "Explain the actual cause-and-effect in plain language." },
    { phrase: "颗粒度", category: "buzzword", severity: "medium", penalty: 7, suggestion: "Replace with 'detail level' or give a concrete example." },
    { phrase: "生态位", category: "buzzword", severity: "medium", penalty: 7, suggestion: "Say clearly who you serve and what you do differently." },
    { phrase: "至关重要", category: "inflation", severity: "medium", penalty: 6, suggestion: "Show what breaks if people skip it instead of declaring it 'crucial'." },
    { phrase: "不难发现", category: "filler", severity: "medium", penalty: 6, suggestion: "Cut the throat-clearing phrase and state the observation directly." },
    { phrase: "显而易见", category: "filler", severity: "medium", penalty: 6, suggestion: "If it is obvious, show the proof and move on." },
    { phrase: "深入探讨", category: "filler", severity: "medium", penalty: 6, suggestion: "Say what specific question you are unpacking." },
    { phrase: "无缝衔接", category: "buzzword", severity: "medium", penalty: 7, suggestion: "Describe the actual handoff between tools or steps." },
    { phrase: "彰显了", category: "inflation", severity: "medium", penalty: 6, suggestion: "Let the fact stand on its own without grand commentary." },
    { phrase: "标志着", category: "inflation", severity: "medium", penalty: 6, suggestion: "State what changed before and after." },
    { phrase: "在这个快节奏", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Start with a specific moment, tension, or contrarian observation." },
    { phrase: "信息爆炸的时代", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Delete the era-setting opener and start in line 1 of the story." },
    { phrase: "随着AI技术的飞速发展", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Cut the macro opening. Describe what happened on your screen today." },
    { phrase: "随着 AI 技术的飞速发展", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Cut the macro opening. Describe what happened on your screen today." },
    { phrase: "让我们拭目以待", category: "cliche-closer", severity: "high", penalty: 10, suggestion: "End with a concrete decision, next step, or sharp question." },
    { phrase: "愿你我都能成为更好的自己", category: "cliche-closer", severity: "high", penalty: 12, suggestion: "Drop the greeting-card ending and leave one practical takeaway." },
  ];

  const EN_RULES = [
    { phrase: "delve", category: "buzzword", severity: "high", penalty: 10, suggestion: "Use 'look at', 'unpack', 'test', or 'read' instead.", wordBoundary: true },
    { phrase: "tapestry", category: "buzzword", severity: "high", penalty: 12, suggestion: "Replace with the specific mix of things you actually mean.", wordBoundary: true },
    { phrase: "in today's fast-paced world", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Cut this opener entirely. Lead with a concrete problem or fact." },
    { phrase: "in conclusion", category: "cliche-closer", severity: "high", penalty: 9, suggestion: "Delete it. Your final paragraph should land cleanly on its own." },
    { phrase: "game-changer", category: "inflation", severity: "high", penalty: 9, suggestion: "Show the before/after metric or time saved instead." },
    { phrase: "seamlessly", category: "buzzword", severity: "medium", penalty: 7, suggestion: "Show how the two steps actually connect (or what friction remains).", wordBoundary: true },
    { phrase: "leverage", category: "buzzword", severity: "medium", penalty: 6, suggestion: "Try 'use', 'build on', or 'turn into'.", wordBoundary: true },
    { phrase: "unlock the full potential", category: "inflation", severity: "high", penalty: 11, suggestion: "Name the exact capability unlocked." },
    { phrase: "it's worth noting", category: "filler", severity: "medium", penalty: 6, suggestion: "If it is worth noting, just state it directly." },
    { phrase: "it is worth noting", category: "filler", severity: "medium", penalty: 6, suggestion: "If it is worth noting, just state it directly." },
    { phrase: "testament to", category: "inflation", severity: "high", penalty: 9, suggestion: "Cite the concrete evidence instead of declaring it a testament." },
    { phrase: "moreover", category: "filler", severity: "low", penalty: 4, suggestion: "Try 'also', 'and', or start a short new sentence.", wordBoundary: true },
    { phrase: "furthermore", category: "filler", severity: "low", penalty: 5, suggestion: "Drop the transition word if the next sentence follows logically.", wordBoundary: true },
  ];

  const SAMPLES = {
    en: "In today's fast-paced world, solo builders must delve into AI workflows to seamlessly leverage automation and unlock the full potential of their content. Moreover, it is worth noting that this approach is a true game-changer and a testament to modern productivity. In conclusion, not only does it save time but also transforms your output!",
    zh: "随着AI技术的飞速发展，在这个快节奏、信息爆炸的时代，一人公司要学会用工具赋能业务，找到核心抓手，打通内容闭环的底层逻辑。不难发现，这不仅是一种提效方法，更是一次认知升级。总而言之，让我们拭目以待，愿你我都能成为更好的自己！",
    clean: "Most solo builders do not have a prompt problem. They keep re-explaining their audience, tone, and banned buzzwords every time they open a blank chat.\n\nFix it with one reusable context file and a blunt topic critique before writing line 1. Spend 20% of your energy tuning the spec and 80% on judgment.",
  };

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function countWords(text) {
    const t = text.trim();
    if (!t) return 0;
    const cjk = (t.match(/[\u4e00-\u9fff]/g) || []).length;
    const latin = (t.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9_'-]+/g) || []).length;
    return cjk + latin;
  }

  function getGrade(score) {
    if (score >= 90) return "A";
    if (score >= 78) return "B";
    if (score >= 60) return "C";
    if (score >= 40) return "D";
    return "F";
  }

  function lintTextLocal(text) {
    const input = String(text || "");
    const wordCount = countWords(input);
    const findings = [];
    const highlights = [];
    let penalty = 0;

    for (const rule of ZH_RULES) {
      const re = new RegExp(escapeRegExp(rule.phrase), "g");
      const matches = input.match(re);
      if (matches) {
        findings.push({ phrase: rule.phrase, category: rule.category, severity: rule.severity, suggestion: rule.suggestion, count: matches.length });
        highlights.push(rule.phrase);
        penalty += rule.penalty * Math.min(matches.length, 3);
      }
    }

    for (const rule of EN_RULES) {
      const b = rule.wordBoundary ? "\\b" : "";
      const re = new RegExp(`${b}${escapeRegExp(rule.phrase)}${b}`, "gi");
      const matches = input.match(re);
      if (matches) {
        findings.push({ phrase: rule.phrase, category: rule.category, severity: rule.severity, suggestion: rule.suggestion, count: matches.length });
        highlights.push(rule.phrase);
        penalty += rule.penalty * Math.min(matches.length, 3);
      }
    }

    const zhPair = input.match(/不仅[^。！？\n]{0,40}更是/g);
    if (zhPair) {
      findings.push({ phrase: "不仅……更是……", category: "structure", severity: zhPair.length > 1 ? "high" : "medium", suggestion: "State the sharper claim once instead of using a stacked pivot.", count: zhPair.length });
      penalty += (zhPair.length > 1 ? 10 : 6) * Math.min(zhPair.length, 3);
    }

    const enPair = input.match(/\bnot only\b[^.!?\n]{0,80}\bbut(?:\s+also)?\b/gi);
    if (enPair) {
      findings.push({ phrase: "not only ... but also", category: "structure", severity: enPair.length > 1 ? "high" : "medium", suggestion: "Drop the rhetorical drumroll and state the second point directly.", count: enPair.length });
      penalty += (enPair.length > 1 ? 10 : 6) * Math.min(enPair.length, 3);
    }

    const excl = (input.match(/[!！]/g) || []).length;
    if (excl >= 4 || (wordCount > 0 && wordCount < 120 && excl >= 3)) {
      findings.push({ phrase: `${excl} exclamation marks`, category: "tone", severity: "medium", suggestion: "Cut hype punctuation. Let facts carry the energy.", count: excl });
      penalty += 6;
    }

    const score = Math.max(0, Math.min(100, 100 - penalty));
    const grade = getGrade(score);
    const issueCount = findings.reduce((sum, f) => sum + f.count, 0);
    const summary = wordCount === 0
      ? "Paste text or load a sample to inspect AI-slop signals."
      : findings.length === 0
        ? "Clean human voice. Zero banned AI-slop clichés detected."
        : `Found ${findings.length} flagged pattern(s) (${issueCount} hit(s)).`;

    return { score, grade, wordCount, issueCount, findings, highlights, summary };
  }

  function highlightText(text, phrases) {
    if (!text.trim()) return `<span class="muted">Flagged phrases will be highlighted inline here.</span>`;
    let html = escapeHtml(text);
    const sorted = [...new Set(phrases)].sort((a, b) => b.length - a.length);
    for (const p of sorted) {
      const escaped = escapeHtml(p);
      const isAscii = /^[\x00-\x7F]+$/.test(p);
      const pattern = isAscii && !p.includes(" ")
        ? `\\b${escapeRegExp(escaped)}\\b`
        : escapeRegExp(escaped);
      html = html.replace(new RegExp(pattern, "gi"), (m) => `<mark class="slop-mark">${m}</mark>`);
    }
    return html;
  }

  function renderLint() {
    const text = document.getElementById("lintInput").value;
    const res = lintTextLocal(text);

    document.getElementById("lintScoreNum").textContent = res.wordCount ? String(res.score) : "--";
    const gradeEl = document.getElementById("lintGradeBadge");
    gradeEl.textContent = res.wordCount ? `Grade ${res.grade}` : "—";
    gradeEl.className = `grade-badge grade-${res.grade.toLowerCase()}`;

    const bar = document.getElementById("lintScoreBar");
    bar.style.width = res.wordCount ? `${res.score}%` : "0%";
    bar.style.background = res.score >= 78 ? "var(--ok)" : res.score >= 60 ? "var(--warn)" : "var(--danger)";

    document.getElementById("lintSummary").textContent = res.summary;
    document.getElementById("lintHighlight").innerHTML = highlightText(text, res.highlights);

    const list = document.getElementById("lintFindings");
    if (res.findings.length === 0) {
      list.innerHTML = res.wordCount
        ? `<div class="finding-item" style="border-left-color: var(--ok);"><strong>Clean pass.</strong> No banned buzzwords or cliché openers found.</div>`
        : "";
      return;
    }

    list.innerHTML = res.findings
      .map(
        (item) => `
        <div class="finding-item sev-${escapeHtml(item.severity)}">
          <div class="finding-head">
            <strong>"${escapeHtml(item.phrase)}" ×${item.count}</strong>
            <span>${escapeHtml(item.severity.toUpperCase())} · ${escapeHtml(item.category)}</span>
          </div>
          <div class="muted">${escapeHtml(item.suggestion)}</div>
        </div>`
      )
      .join("");
  }

  function getDemoText(mode, input) {
    const clean = (input || "Why solo builders burn out using AI").trim();
    if (mode === "critique") {
      return [
        "> [DEMO MODE — No XAI_API_KEY used. Paste your key above to run live on Grok.]",
        "",
        `### 1. 4-Dimension Scorecard (Topic: "${clean}")`,
        "",
        "| Dimension | Score | Blunt Editor Verdict |",
        "| :--- | :---: | :--- |",
        "| Pain-Point Reality | 4/5 | Solo builders genuinely lose evenings babysitting AI drafts. |",
        "| Contrarian Edge | 2/5 | Generic framing sounds like every second AI newsletter. |",
        "| Author Irreplaceability | 2/5 | Remove your name and anyone could post this. |",
        "| Distribution Hook | 3/5 | Needs a concrete fix or diff to earn replies. |",
        "",
        "Verdict: [Reposition] — Real pain, soft angle. Lead with one concrete failure + fix.",
        "",
        "### 2. 2 Fatal Flaws",
        "1. Macro framing kills curiosity. Open on the blinking cursor and re-explaining context.",
        "2. Zero before/after cost. Cite real minutes saved instead of abstract burnout talk.",
        "",
        "### 3. 3 Sharper Angles",
        "1. Pain-Point Direct — \"I stopped hoarding prompts after rewriting one draft 4 times\"",
        "2. Contrarian Take — \"Your AI workflow needs 1 context file and 20 banned words, not 10 plugins\"",
        "3. Personal-Story — \"My 20/80 writing loop: 20% rulebook setup, 80% real judgment\"",
        "",
        "### 4. 3 Anti-Hallucination Questions",
        "1. Which task made you close your laptop frustrated in the last 14 days?",
        "2. Which 3 AI-slop phrases annoy you most in your own first drafts?",
        "3. What one checklist or script actually saved time on your last shipped piece?",
      ].join("\n");
    }

    if (mode === "rewrite") {
      return [
        "> [DEMO MODE — No XAI_API_KEY used. Paste your key above to run live on Grok.]",
        "",
        "### 1. Rewritten Draft",
        "",
        "Most solo builders do not have a prompt problem. They have a context-repeat problem.",
        "",
        "Open a blank chat and you re-explain your audience, tone, and banned buzzwords all over again. Twenty minutes later, you still rewrite the whole draft by hand.",
        "",
        "Keep it boring: maintain one voice spec, ban the clichés you hate, and run a blunt editorial check before generating prose.",
        "",
        "[NEED FACT: add one concrete time saved or example from your latest draft.]",
        "",
        "### 2. 3 Key Edits Made",
        "- Cut 'in today's fast-paced world', 'delve', 'leverage', 'seamlessly', and 'game-changer'.",
        "- Replaced vague claims with concrete blank-chat friction.",
        "- Shortened paragraphs to 1–3 sentences for fast scanning.",
      ].join("\n");
    }

    const shortTopic = clean.slice(0, 72);
    return [
      "> [DEMO MODE — Free X account safe: every post below is strictly <= 280 chars.]",
      "",
      "**Post 1/3**",
      "I turned my anti-AI-slop writing SOP into a zero-dep Node CLI & web tool built for the Grok API.",
      "",
      `Milestone: ${shortTopic}`,
      "",
      "Instant ZH+EN cliché linting + blunt 4-dimension topic critique before you waste 2 hrs drafting.",
      "",
      "**Post 2/3**",
      "AI defaults to polite fluff ('delve', 'game-changer', 'empower'). My workflow splits energy 20/80:",
      "- 20% maintaining reusable specs & rules",
      "- 80% human judgment & real stories",
      "",
      "Grok handles the ruthless critique pass.",
      "",
      "**Post 3/3**",
      "MIT-licensed, pure Node.js (zero npm deps). Runs offline in --demo mode or live with XAI_API_KEY.",
      "",
      "Attach a CLI screenshot or linter diff to Post 1 for real builder feedback.",
      "",
      "### Grok Live X-Search Prompts",
      "1. Search recent X posts from solo founders complaining about AI-sounding drafts.",
      "2. Find builders shipping CLI tools on the Grok API this week and check what sparked replies.",
    ].join("\n");
  }

  function buildPromptMessages(mode, input, platform, language, lintSummary) {
    const langRule = language === "zh"
      ? "Respond in natural, idiomatic Simplified Chinese."
      : "Respond in crisp, direct English.";

    if (mode === "critique") {
      return [
        {
          role: "system",
          content: `You are a blunt Chief Editor (Skill 05). Zero flattery. Never fabricate facts. Output: 1) 4-Dimension Scorecard table (Pain-Point Reality, Contrarian Edge, Author Irreplaceability, Distribution Hook, 1-5 each + Verdict [Ship Now/Reposition/Kill]), 2) 2 Fatal Flaws, 3) 3 Sharper Angles, 4) 3 Anti-Hallucination Questions. ${langRule}`,
        },
        { role: "user", content: `Platform: ${platform}\nTopic: ${input}` },
      ];
    }

    if (mode === "rewrite") {
      return [
        {
          role: "system",
          content: `You are a writing partner using R-C-B-F (Skill 01). Hard-ban AI-slop clichés (ZH: 赋能, 抓手, 闭环, 底层逻辑, 总而言之; EN: delve, tapestry, leverage, seamlessly, game-changer, in conclusion). Never fabricate facts — mark gaps as [NEED FACT: ...]. Output: 1) Rewritten draft, 2) 3 key edits, 3) missing-fact questions. ${langRule}`,
        },
        { role: "user", content: `${lintSummary ? lintSummary + "\n\n" : ""}Draft:\n${input}` },
      ];
    }

    return [
      {
        role: "system",
        content: `Generate a 3-post X build-in-public mini-thread for a FREE X account. Every post MUST be <= 280 chars. Also include 1 suggested screenshot for Post 1 and 2 Grok live X-search prompts. Zero hashtags spam. ${langRule}`,
      },
      { role: "user", content: `Milestone: ${input}` },
    ];
  }

  async function callGrokBrowser({ mode, input, platform, language, apiKey, lintSummary }) {
    const messages = buildPromptMessages(mode, input, platform, language, lintSummary);
    const resp = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model: "grok-3", messages, temperature: 0.6 }),
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      throw new Error(`HTTP ${resp.status} ${errText.slice(0, 200)}`);
    }
    const data = await resp.json();
    return data?.choices?.[0]?.message?.content || "Empty response from Grok API.";
  }

  async function runAction({ mode, input, platform, language, outputEl, statusEl, buttonEl }) {
    const apiKey = document.getElementById("apiKeyInput").value.trim();
    if (!input.trim()) {
      outputEl.textContent = "Please enter some text first.";
      return;
    }

    buttonEl.disabled = true;
    statusEl.textContent = apiKey ? "Calling Grok..." : "Running demo...";

    const lintSummary = mode === "rewrite" ? lintTextLocal(input).summary : "";

    try {
      if (!apiKey) {
        outputEl.textContent = getDemoText(mode, input);
        statusEl.textContent = "Demo output ready";
        return;
      }

      // Prefer local /api/run when served via `grok-opc serve`; fall back cleanly to direct xAI API on static hosting.
      let handled = false;
      if (location.protocol === "http:" || location.protocol === "https:") {
        try {
          const r = await fetch("/api/run", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, input, platform, language, apiKey }),
          });
          if (r.ok && (r.headers.get("content-type") || "").includes("application/json")) {
            const payload = await r.json();
            outputEl.textContent = payload.output || "";
            statusEl.textContent = `Live (${payload.model || "grok-3"})`;
            handled = true;
          }
        } catch {
          handled = false;
        }
      }

      if (!handled) {
        const text = await callGrokBrowser({ mode, input, platform, language, apiKey, lintSummary });
        outputEl.textContent = text;
        statusEl.textContent = "Live (direct Grok API)";
      }
    } catch (err) {
      outputEl.textContent = `Request failed: ${err?.message || err}\n\nTip: Clear XAI_API_KEY to preview in offline demo mode, or run locally via "grok-opc serve" to avoid browser CORS limits.`;
      statusEl.textContent = "Error";
    } finally {
      buttonEl.disabled = false;
    }
  }

  function updateModeIndicator() {
    const hasKey = Boolean(document.getElementById("apiKeyInput").value.trim());
    const el = document.getElementById("modeIndicator");
    el.textContent = hasKey ? "Live Grok API Mode" : "Demo Mode (Offline)";
    el.className = hasKey ? "mode-pill mode-live" : "mode-pill mode-demo";
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab").forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".panel").forEach((panel) => {
      const active = panel.id === `panel-${tabName}`;
      panel.classList.toggle("active", active);
      panel.hidden = !active;
    });
  }

  // Wire UI events
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("apiKeyInput").addEventListener("input", updateModeIndicator);
  document.getElementById("runLintBtn").addEventListener("click", renderLint);
  document.getElementById("lintInput").addEventListener("input", renderLint);

  document.getElementById("sampleEnBtn").addEventListener("click", () => {
    document.getElementById("lintInput").value = SAMPLES.en;
    renderLint();
  });
  document.getElementById("sampleZhBtn").addEventListener("click", () => {
    document.getElementById("lintInput").value = SAMPLES.zh;
    renderLint();
  });
  document.getElementById("sampleCleanBtn").addEventListener("click", () => {
    document.getElementById("lintInput").value = SAMPLES.clean;
    renderLint();
  });

  document.getElementById("runCritiqueBtn").addEventListener("click", () => {
    runAction({
      mode: "critique",
      input: document.getElementById("critiqueInput").value,
      platform: document.getElementById("critiquePlatform").value,
      language: document.getElementById("critiqueLang").value,
      outputEl: document.getElementById("critiqueOutput"),
      statusEl: document.getElementById("critiqueStatus"),
      buttonEl: document.getElementById("runCritiqueBtn"),
    });
  });

  const rewriteModeSelect = document.getElementById("rewriteModeSelect");
  const modeRewriteBtn = document.getElementById("modeRewriteBtn");
  const modeXAngleBtn = document.getElementById("modeXAngleBtn");

  function syncRewriteMode(mode) {
    rewriteModeSelect.value = mode;
    modeRewriteBtn.dataset.active = String(mode === "rewrite");
    modeXAngleBtn.dataset.active = String(mode === "x-angle");
    document.getElementById("rewriteLintHint").textContent =
      mode === "rewrite"
        ? "Linter runs automatically before rewriting."
        : "Every generated X post stays strictly <= 280 chars.";
  }

  modeRewriteBtn.addEventListener("click", () => syncRewriteMode("rewrite"));
  modeXAngleBtn.addEventListener("click", () => syncRewriteMode("x-angle"));
  rewriteModeSelect.addEventListener("change", () => syncRewriteMode(rewriteModeSelect.value));

  document.getElementById("runRewriteBtn").addEventListener("click", () => {
    const mode = rewriteModeSelect.value;
    runAction({
      mode,
      input: document.getElementById("rewriteInput").value,
      platform: mode === "x-angle" ? "x" : "blog",
      language: document.getElementById("rewriteLang").value,
      outputEl: document.getElementById("rewriteOutput"),
      statusEl: document.getElementById("rewriteStatus"),
      buttonEl: document.getElementById("runRewriteBtn"),
    });
  });

  // Initial state: load English sample so the linter looks alive immediately
  document.getElementById("lintInput").value = SAMPLES.en;
  renderLint();
  updateModeIndicator();
})();
