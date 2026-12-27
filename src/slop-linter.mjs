/**
 * Bilingual (ZH + EN) deterministic AI-slop linter.
 * Zero external dependencies — runs identically in Node.js CLI, server, and browser.
 */

export const ZH_RULES = [
  // Buzzwords directly from Skill 01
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
  // Cliché openers & closers from Skill 01
  { phrase: "在这个快节奏", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Start with a specific moment, tension, or contrarian observation." },
  { phrase: "信息爆炸的时代", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Delete the era-setting opener and start in line 1 of the story." },
  { phrase: "随着AI技术的飞速发展", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Cut the macro opening. Describe what happened on your screen today." },
  { phrase: "随着 AI 技术的飞速发展", category: "cliche-opener", severity: "high", penalty: 12, suggestion: "Cut the macro opening. Describe what happened on your screen today." },
  { phrase: "让我们拭目以待", category: "cliche-closer", severity: "high", penalty: 10, suggestion: "End with a concrete decision, next step, or sharp question." },
  { phrase: "愿你我都能成为更好的自己", category: "cliche-closer", severity: "high", penalty: 12, suggestion: "Drop the greeting-card ending and leave one practical takeaway." },
];

export const EN_RULES = [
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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countPattern(text, regex) {
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

function estimateWordCount(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const cjk = (trimmed.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (trimmed.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9_'-]+/g) || []).length;
  return cjk + latin;
}

function getGrade(score) {
  if (score >= 90) return "A";
  if (score >= 78) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

/**
 * Analyze Chinese and/or English draft text for AI-slop phrasing and structural clichés.
 * @param {string} text
 * @returns {{
 *   score: number,
 *   grade: string,
 *   wordCount: number,
 *   issueCount: number,
 *   findings: Array<{ phrase: string, category: string, severity: string, suggestion: string, count: number }>,
 *   summary: string
 * }}
 */
export function lintText(text) {
  const input = String(text || "");
  const wordCount = estimateWordCount(input);
  const findings = [];
  let penalty = 0;

  for (const rule of ZH_RULES) {
    const regex = new RegExp(escapeRegExp(rule.phrase), "g");
    const count = countPattern(input, regex);
    if (count > 0) {
      findings.push({
        phrase: rule.phrase,
        category: rule.category,
        severity: rule.severity,
        suggestion: rule.suggestion,
        count,
      });
      penalty += rule.penalty * Math.min(count, 3);
    }
  }

  for (const rule of EN_RULES) {
    const boundary = rule.wordBoundary ? "\\b" : "";
    const regex = new RegExp(`${boundary}${escapeRegExp(rule.phrase)}${boundary}`, "gi");
    const count = countPattern(input, regex);
    if (count > 0) {
      findings.push({
        phrase: rule.phrase,
        category: rule.category,
        severity: rule.severity,
        suggestion: rule.suggestion,
        count,
      });
      penalty += rule.penalty * Math.min(count, 3);
    }
  }

  // Structural check 1: Chinese "不仅……更是……"
  const zhNotOnlyRegex = /不仅[^。！？\n]{0,40}更是/g;
  const zhNotOnlyCount = countPattern(input, zhNotOnlyRegex);
  if (zhNotOnlyCount > 0) {
    findings.push({
      phrase: "不仅……更是……",
      category: "structure",
      severity: zhNotOnlyCount > 1 ? "high" : "medium",
      suggestion: "State the sharper claim once instead of using a stacked 'not only... but also' pivot.",
      count: zhNotOnlyCount,
    });
    penalty += (zhNotOnlyCount > 1 ? 10 : 6) * Math.min(zhNotOnlyCount, 3);
  }

  // Structural check 2: English "not only ... but also"
  const enNotOnlyRegex = /\bnot only\b[^.!?\n]{0,80}\bbut(?:\s+also)?\b/gi;
  const enNotOnlyCount = countPattern(input, enNotOnlyRegex);
  if (enNotOnlyCount > 0) {
    findings.push({
      phrase: "not only ... but also",
      category: "structure",
      severity: enNotOnlyCount > 1 ? "high" : "medium",
      suggestion: "Drop the rhetorical drumroll and make the second point directly.",
      count: enNotOnlyCount,
    });
    penalty += (enNotOnlyCount > 1 ? 10 : 6) * Math.min(enNotOnlyCount, 3);
  }

  // Structural check 3: Excessive exclamation marks
  const exclamations = countPattern(input, /[!！]/g);
  if (exclamations >= 4 || (wordCount > 0 && wordCount < 120 && exclamations >= 3)) {
    findings.push({
      phrase: `${exclamations} exclamation marks`,
      category: "tone",
      severity: "medium",
      suggestion: "Cut hype punctuation. Let specific facts carry the energy.",
      count: exclamations,
    });
    penalty += 6;
  }

  // Structural check 4: Monotonous wall-of-text paragraphs
  const paragraphs = input
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const longParagraphs = paragraphs.filter((p) => estimateWordCount(p) >= 220).length;
  if (longParagraphs > 0) {
    findings.push({
      phrase: `${longParagraphs} long paragraph(s) (220+ words/chars)`,
      category: "readability",
      severity: "low",
      suggestion: "Break long blocks into 1–4 sentence paragraphs so readers can scan quickly.",
      count: longParagraphs,
    });
    penalty += Math.min(longParagraphs * 5, 10);
  }

  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = getGrade(score);
  const issueCount = findings.reduce((sum, item) => sum + item.count, 0);

  let summary;
  if (wordCount === 0) {
    summary = "No text provided. Paste a Chinese or English draft to lint.";
  } else if (findings.length === 0) {
    summary = "Clean human voice. Zero banned AI-slop clichés or stacked patterns detected.";
  } else {
    summary = `Found ${findings.length} flagged pattern(s) (${issueCount} total hit(s)). Human-voice score: ${score}/100 (${grade}).`;
  }

  return {
    score,
    grade,
    wordCount,
    issueCount,
    findings,
    summary,
  };
}

/**
 * Render a readable terminal report for CLI output.
 */
export function formatLintReport(result) {
  const lines = [
    `AI-Slop Lint Report`,
    `-------------------`,
    `Human-Voice Score : ${result.score}/100 (Grade ${result.grade})`,
    `Length            : ${result.wordCount} words/chars`,
    `Issues Found      : ${result.findings.length} pattern(s), ${result.issueCount} hit(s)`,
    `Summary           : ${result.summary}`,
  ];

  if (result.findings.length > 0) {
    lines.push("", "Findings:");
    for (const item of result.findings) {
      lines.push(
        `- [${item.severity.toUpperCase()}] "${item.phrase}" x${item.count} (${item.category})`
      );
      lines.push(`  Fix: ${item.suggestion}`);
    }
  }

  return lines.join("\n");
}
