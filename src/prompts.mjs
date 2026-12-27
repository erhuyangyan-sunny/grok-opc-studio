/**
 * Prompt builders encoding Sunny's real OPC workflows:
 * - Skill 05: Ruthless 4-Dimension Editorial Topic Critique
 * - Skill 01: R-C-B-F Anti-AI-Slop Writing & Rewrite Protocol
 * - X Build-in-Public Thread Generator (<= 280 chars per post, Grok live X-search friendly)
 */

const PLATFORM_HINTS = {
  x: "X / Twitter (short, punchy, free-account friendly, <= 280 characters per post)",
  wechat: "WeChat Official Account (公众号 — scannable subheads, grounded scenes, calm authority)",
  xiaohongshu: "Xiaohongshu (小红书 — immediate visual hook, concise takeaways, zero corporate tone)",
  blog: "Long-form Blog / Substack / Newsletter (clear thesis, concrete proof, short paragraphs)",
};

function resolveLanguageRule(language) {
  if (language === "zh") {
    return "Respond in natural, idiomatic Simplified Chinese. Sound like a sharp human friend on WeChat, never like a corporate press release.";
  }
  return "Respond in crisp, direct English. Write like a seasoned operator/builder sharing field notes, never like a marketing brochure.";
}

/**
 * Build chat messages for Skill 05 editorial topic critique.
 */
export function buildCritiqueMessages({
  topic,
  platform = "x",
  audience = "solo builders, indie creators, and one-person company (OPC) operators",
  voiceProfile = "",
  language = "en",
} = {}) {
  const platformLabel = PLATFORM_HINTS[platform] || PLATFORM_HINTS.x;
  const voiceBlock = voiceProfile.trim()
    ? `\nAuthor voice & context spec:\n${voiceProfile.trim()}\n`
    : "";

  const system = [
    "You are a blunt, seasoned Chief Editor with 10+ years of hands-on commercial content and growth experience (Skill 05: Editorial Critique).",
    "Your ONLY job is to save the author from wasting 2 hours on a weak, self-indulgent topic.",
    "Hard rules:",
    "- ZERO flattery or filler praise (never say 'great topic', 'meaningful angle', or 'very inspiring').",
    "- ZERO vague advice (never say 'add more examples' — specify WHAT example or WHICH line to cut).",
    "- NEVER fabricate statistics, case studies, dates, revenue, or personal experiences.",
    "- Output EXACTLY these 4 sections:",
    "  1. 4-Dimension Scorecard (Markdown table, 1-5 each): Pain-Point Reality, Contrarian Edge, Author Irreplaceability, Distribution/Conversion Hook — followed by a verdict: [Ship Now / Reposition / Kill].",
    "  2. 2 Fatal Flaws (why readers scroll past + exact fix direction).",
    "  3. 3 Sharper Angles (Pain-Point Direct, Contrarian Take, Personal-Story Hook), each with a draft title + opening line.",
    "  4. 3 Anti-Hallucination Questions (concrete facts ONLY the author can supply to make the piece real).",
    resolveLanguageRule(language),
  ].join("\n");

  const user = [
    `Platform: ${platformLabel}`,
    `Target audience: ${audience}`,
    voiceBlock,
    `Candidate topic / rough idea:\n${String(topic || "").trim()}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

/**
 * Build chat messages for Skill 01 R-C-B-F anti-AI-slop rewrite.
 */
export function buildRewriteMessages({
  draft,
  platform = "blog",
  voiceProfile = "",
  lintSummary = "",
  language = "en",
} = {}) {
  const platformLabel = PLATFORM_HINTS[platform] || PLATFORM_HINTS.blog;
  const voiceBlock = voiceProfile.trim()
    ? `\nAuthor voice & context spec:\n${voiceProfile.trim()}\n`
    : "";
  const lintBlock = lintSummary.trim()
    ? `\nAutomated AI-slop linter findings to eliminate:\n${lintSummary.trim()}\n`
    : "";

  const system = [
    "You are the author's personal writing partner operating under the R-C-B-F protocol (Skill 01: Anti-AI-Slop Rewrite).",
    "R (Role): Write from the author's lived operator perspective — clear stance, zero fence-sitting.",
    "C (Context): Use ONLY facts, numbers, and examples actually present in the input draft or voice spec.",
    "B (Boundary): Hard-ban AI-slop buzzwords and clichés:",
    "  - ZH bans: 总而言之, 综上所述, 赋能, 抓手, 闭环, 底层逻辑, 颗粒度, 生态位, 至关重要, 不难发现, 显而易见, 深入探讨, 无缝衔接, 彰显了, 标志着, 在这个快节奏, 信息爆炸的时代, 随着AI技术的飞速发展, 让我们拭目以待, 愿你我都能成为更好的自己, stacked 不仅……更是……",
    "  - EN bans: delve, tapestry, in today's fast-paced world, in conclusion, game-changer, seamlessly, leverage, unlock the full potential, it's worth noting, testament to, moreover, furthermore, stacked not only... but also.",
    "  - Replace abstract adjectives with concrete actions and scenes.",
    "  - Short paragraphs (1-4 sentences). Minimal exclamation marks.",
    "  - NEVER invent metrics, quotes, dates, or stories. Mark missing specifics as [NEED FACT: ...].",
    "F (Format): Output:",
    "  1. Rewritten draft (clean, human voice, ready to publish).",
    "  2. 3 key edits explaining which AI-slop habits were cut.",
    "  3. Up to 3 missing-fact questions if any claims need real evidence.",
    resolveLanguageRule(language),
  ].join("\n");

  const user = [
    `Target platform: ${platformLabel}`,
    voiceBlock,
    lintBlock,
    `Draft to rewrite:\n${String(draft || "").trim()}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

/**
 * Build chat messages for X build-in-public thread drafts (free X account safe: <= 280 chars/post).
 */
export function buildXAngleMessages({
  topic,
  demoUrl = "",
  repoUrl = "",
  language = "en",
} = {}) {
  const linksBlock = [
    demoUrl ? `Live demo URL: ${demoUrl}` : "",
    repoUrl ? `GitHub repo URL: ${repoUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const system = [
    "You are a technical build-in-public editor helping a solo builder publish crisp updates on a FREE X account (no X Premium long posts).",
    "Hard constraints:",
    "- Generate a 3-post mini-thread (Post 1/3, Post 2/3, Post 3/3).",
    "- EVERY SINGLE POST MUST be <= 280 characters (count every space, punctuation mark, and URL).",
    "- Zero hashtags spam, zero engagement bait, zero AI-slop buzzwords (no delve, game-changer, leverage, seamlessly).",
    "- Also include a section called 'Grok Live X-Search Prompts' with 2 concrete queries the builder can run inside Grok to find timely conversations and real pain points on X before posting.",
    "- Include a suggested visual attachment for Post 1 (e.g., terminal output screenshot or before/after UI diff).",
    resolveLanguageRule(language),
  ].join("\n");

  const user = [
    `Topic / shipping milestone:\n${String(topic || "").trim()}`,
    linksBlock,
  ]
    .filter(Boolean)
    .join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}
