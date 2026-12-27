import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { lintText, formatLintReport } from "../src/slop-linter.mjs";
import {
  buildCritiqueMessages,
  buildRewriteMessages,
  buildXAngleMessages,
} from "../src/prompts.mjs";
import { callGrok, getDemoResponse } from "../src/grok-client.mjs";
import { createAppServer } from "../src/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "grok-opc.mjs");

test("slop-linter flags Chinese AI-slop clichés and stacked patterns", () => {
  const sample =
    "随着AI技术的飞速发展，赋能闭环底层逻辑总而言之至关重要。这不仅是工具升级，更是思维革命！让我们拭目以待！！！";
  const res = lintText(sample);
  const phrases = res.findings.map((f) => f.phrase);

  assert.ok(phrases.includes("随着AI技术的飞速发展"));
  assert.ok(phrases.includes("赋能"));
  assert.ok(phrases.includes("闭环"));
  assert.ok(phrases.includes("底层逻辑"));
  assert.ok(phrases.includes("总而言之"));
  assert.ok(phrases.includes("至关重要"));
  assert.ok(phrases.includes("让我们拭目以待"));
  assert.ok(phrases.includes("不仅……更是……"));
  assert.ok(res.score < 50, `Expected low score for heavy slop, got ${res.score}`);
  assert.match(formatLintReport(res), /Human-Voice Score/);
});

test("slop-linter flags English AI-slop clichés and stacked patterns", () => {
  const sample =
    "In today's fast-paced world, we must delve into a rich tapestry to seamlessly leverage AI. Moreover, it's worth noting this game-changer is a testament to progress. In conclusion, not only does it unlock the full potential but also saves hours.";
  const res = lintText(sample);
  const phrases = res.findings.map((f) => f.phrase);

  for (const expected of [
    "in today's fast-paced world",
    "delve",
    "tapestry",
    "seamlessly",
    "leverage",
    "moreover",
    "it's worth noting",
    "game-changer",
    "testament to",
    "in conclusion",
    "unlock the full potential",
    "not only ... but also",
  ]) {
    assert.ok(phrases.includes(expected), `Expected to flag "${expected}"`);
  }
  assert.equal(res.grade, "F");
});

test("slop-linter gives clean human writing a high score", () => {
  const clean =
    "Most solo builders do not have a prompt problem. They keep re-explaining context every time they open a blank chat.\n\nKeep one short voice file and check your topic before writing line one.";
  const res = lintText(clean);
  assert.equal(res.score, 100);
  assert.equal(res.grade, "A");
  assert.equal(res.findings.length, 0);
});

test("prompt builders encode Skill 05, Skill 01, and X <= 280 char rules", () => {
  const critique = buildCritiqueMessages({ topic: "Test topic", platform: "x", language: "en" });
  assert.equal(critique.length, 2);
  assert.match(critique[0].content, /4-Dimension Scorecard/);
  assert.match(critique[0].content, /Ship Now \/ Reposition \/ Kill/);
  assert.match(critique[1].content, /Test topic/);

  const rewrite = buildRewriteMessages({
    draft: "delve seamlessly",
    lintSummary: "Found 2 flagged patterns",
    language: "zh",
  });
  assert.match(rewrite[0].content, /R-C-B-F/);
  assert.match(rewrite[0].content, /赋能/);
  assert.match(rewrite[0].content, /Simplified Chinese/);
  assert.match(rewrite[1].content, /Found 2 flagged patterns/);

  const xAngle = buildXAngleMessages({
    topic: "Shipped grok-opc-studio",
    repoUrl: "https://github.com/erhuyangyan-sunny/grok-opc-studio",
  });
  assert.match(xAngle[0].content, /<= 280 characters/);
  assert.match(xAngle[0].content, /Grok Live X-Search Prompts/);
});

test("callGrok succeeds with mocked fetchImpl and handles missing key & HTTP errors", async () => {
  // Missing API key
  await assert.rejects(
    () => callGrok({ messages: [{ role: "user", content: "hi" }], apiKey: "" }),
    /Missing XAI_API_KEY/
  );

  // Mocked success
  let capturedUrl = "";
  let capturedAuth = "";
  const okRes = await callGrok({
    messages: [{ role: "user", content: "ping" }],
    apiKey: "xai-test-key",
    model: "grok-3",
    baseUrl: "https://api.x.ai/v1/",
    fetchImpl: async (url, init) => {
      capturedUrl = url;
      capturedAuth = init.headers.Authorization;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          model: "grok-3",
          choices: [{ message: { content: "  pong from mock grok  " } }],
          usage: { total_tokens: 12 },
        }),
      };
    },
  });
  assert.equal(capturedUrl, "https://api.x.ai/v1/chat/completions");
  assert.equal(capturedAuth, "Bearer xai-test-key");
  assert.equal(okRes.content, "pong from mock grok");
  assert.equal(okRes.usage.total_tokens, 12);

  // Mocked HTTP error
  await assert.rejects(
    () =>
      callGrok({
        messages: [{ role: "user", content: "ping" }],
        apiKey: "xai-bad-key",
        fetchImpl: async () => ({
          ok: false,
          status: 401,
          text: async () => "Invalid API key",
        }),
      }),
    /HTTP 401.*Invalid API key/
  );
});

test("demo x-angle posts are strictly <= 280 characters each", () => {
  const output = getDemoResponse("x-angle", "Open-sourced an anti-AI-slop linter for Grok");
  const sections = output.split(/\*\*Post \d\/3\*\*\n/).slice(1);
  assert.equal(sections.length, 3);
  for (let i = 0; i < sections.length; i++) {
    const body = sections[i].split(/\n###|\n\*\*Post/)[0].trim();
    assert.ok(body.length <= 280, `Post ${i + 1}/3 exceeds 280 chars (${body.length})`);
  }
});

test("CLI commands (--help, lint, critique --demo, rewrite --demo, x-angle --demo)", () => {
  const helpOut = execFileSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
  assert.match(helpOut, /grok-opc lint/);

  const lintOut = execFileSync(
    process.execPath,
    [CLI, "lint", "随着AI技术的飞速发展，赋能闭环底层逻辑总而言之至关重要"],
    { encoding: "utf8" }
  );
  assert.match(lintOut, /赋能/);
  assert.match(lintOut, /底层逻辑/);

  const critiqueOut = execFileSync(
    process.execPath,
    [CLI, "critique", "Why solo creators burn out using AI", "--demo"],
    { encoding: "utf8" }
  );
  assert.match(critiqueOut, /4-Dimension Scorecard/);

  const rewriteOut = execFileSync(
    process.execPath,
    [CLI, "rewrite", "In today's fast-paced world, we delve into AI.", "--demo"],
    { encoding: "utf8" }
  );
  assert.match(rewriteOut, /AI-Slop Lint Report/);
  assert.match(rewriteOut, /Rewritten Draft/);

  const xOut = execFileSync(
    process.execPath,
    [CLI, "x-angle", "Open-sourced an anti-AI-slop linter for Grok", "--demo"],
    { encoding: "utf8" }
  );
  assert.match(xOut, /Post 1\/3/);
  assert.match(xOut, /Grok Live X-Search Prompts/);
});

test("HTTP server serves static workbench, /api/health, /api/lint, and /api/run", async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /grok-opc-studio/);

    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true, service: "grok-opc-studio" });

    const lintRes = await fetch(`${base}/api/lint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "We should delve into this game-changer." }),
    });
    assert.equal(lintRes.status, 200);
    const lintData = await lintRes.json();
    assert.ok(lintData.score < 100);
    assert.ok(lintData.findings.some((f) => f.phrase === "delve"));

    const runRes = await fetch(`${base}/api/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "critique",
        input: "Why solo builders burn out",
        demo: true,
      }),
    });
    assert.equal(runRes.status, 200);
    const runData = await runRes.json();
    assert.equal(runData.ok, true);
    assert.equal(runData.demo, true);
    assert.match(runData.output, /4-Dimension Scorecard/);

    // Path traversal blocked
    const travRes = await fetch(`${base}/../package.json`);
    assert.equal(travRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
