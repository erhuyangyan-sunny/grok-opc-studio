#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { lintText, formatLintReport } from "../src/slop-linter.mjs";
import {
  buildCritiqueMessages,
  buildRewriteMessages,
  buildXAngleMessages,
} from "../src/prompts.mjs";
import { callGrok, getDemoResponse } from "../src/grok-client.mjs";
import { createAppServer } from "../src/server.mjs";

const HELP = `grok-opc — Anti-AI-Slop Linter & Grok Editorial Workbench for Solo Builders

Usage:
  grok-opc lint <text-or-file> [--json]
  grok-opc critique <topic> [--platform x|wechat|xiaohongshu|blog] [--voice <file>] [--lang en|zh] [--demo] [--json]
  grok-opc rewrite <text-or-file> [--platform ...] [--voice <file>] [--lang en|zh] [--demo] [--json]
  grok-opc x-angle <topic> [--repo <url>] [--demo-url <url>] [--lang en|zh] [--demo] [--json]
  grok-opc serve [--port 4173]
  grok-opc --help

Environment variables:
  XAI_API_KEY   Your xAI Grok API key (omit when running with --demo)
  XAI_MODEL     Optional model override (default: grok-3)
  XAI_BASE_URL  Optional endpoint override (default: https://api.x.ai/v1)
`;

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (token.startsWith("--")) {
      const eq = token.indexOf("=");
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (token === "-h") {
      flags.help = true;
    } else {
      positionals.push(token);
    }
  }
  return { positionals, flags };
}

function readTextOrFile(arg) {
  if (!arg) return "";
  const candidate = path.resolve(arg);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return fs.readFileSync(candidate, "utf8");
  }
  return arg;
}

function readOptionalFile(filePath) {
  if (!filePath || filePath === true) return "";
  const candidate = path.resolve(String(filePath));
  if (!fs.existsSync(candidate)) {
    throw new Error(`Voice profile file not found: ${candidate}`);
  }
  return fs.readFileSync(candidate, "utf8");
}

function detectLanguage(text, explicitLang) {
  if (explicitLang === "zh" || explicitLang === "en") return explicitLang;
  return /[\u4e00-\u9fff]/.test(String(text || "")) ? "zh" : "en";
}

async function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const command = positionals[0];

  if (!command || flags.help || command === "help" || command === "--help") {
    console.log(HELP);
    return;
  }

  if (command === "lint") {
    const raw = positionals.slice(1).join(" ");
    if (!raw) {
      throw new Error("Please provide text or a file path. Example: grok-opc lint draft.md");
    }
    const text = readTextOrFile(raw);
    const result = lintText(text);
    if (flags.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(formatLintReport(result));
    }
    return;
  }

  if (command === "serve") {
    const port = Number(flags.port || process.env.PORT || 4173);
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new Error(`Invalid port: ${flags.port}`);
    }
    const server = createAppServer();
    server.listen(port, "127.0.0.1", () => {
      const addr = server.address();
      const actualPort = typeof addr === "object" && addr ? addr.port : port;
      console.log(`grok-opc-studio web workbench running at http://127.0.0.1:${actualPort}`);
      console.log(`Press Ctrl+C to stop.`);
    });
    return;
  }

  if (command === "critique" || command === "rewrite" || command === "x-angle") {
    const raw = positionals.slice(1).join(" ");
    if (!raw) {
      throw new Error(`Please provide input for "${command}". Run grok-opc --help for usage.`);
    }
    const input = command === "rewrite" ? readTextOrFile(raw) : raw;
    const platform =
      typeof flags.platform === "string"
        ? flags.platform
        : command === "x-angle"
          ? "x"
          : "blog";
    const voiceProfile = readOptionalFile(flags.voice);
    const language = detectLanguage(input, flags.lang);
    const lintResult = command === "rewrite" ? lintText(input) : null;

    if (flags.demo) {
      const output = getDemoResponse(command, input);
      if (flags.json) {
        console.log(
          JSON.stringify(
            { ok: true, mode: command, demo: true, model: "demo-offline", lint: lintResult, output },
            null,
            2
          )
        );
      } else {
        if (lintResult) {
          console.log(formatLintReport(lintResult));
          console.log("");
        }
        console.log(output);
      }
      return;
    }

    let messages;
    if (command === "critique") {
      messages = buildCritiqueMessages({ topic: input, platform, voiceProfile, language });
    } else if (command === "rewrite") {
      messages = buildRewriteMessages({
        draft: input,
        platform,
        voiceProfile,
        lintSummary: lintResult ? lintResult.summary : "",
        language,
      });
    } else {
      messages = buildXAngleMessages({
        topic: input,
        demoUrl: typeof flags["demo-url"] === "string" ? flags["demo-url"] : "",
        repoUrl: typeof flags.repo === "string" ? flags.repo : "",
        language,
      });
    }

    const res = await callGrok({ messages });
    if (flags.json) {
      console.log(
        JSON.stringify(
          {
            ok: true,
            mode: command,
            demo: false,
            model: res.model,
            usage: res.usage,
            lint: lintResult,
            output: res.content,
          },
          null,
          2
        )
      );
    } else {
      if (lintResult) {
        console.log(formatLintReport(lintResult));
        console.log("");
      }
      console.log(res.content);
    }
    return;
  }

  throw new Error(`Unknown command "${command}". Run grok-opc --help for usage.`);
}

main().catch((err) => {
  console.error(`Error: ${err?.message || err}`);
  process.exit(1);
});
