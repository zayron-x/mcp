#!/usr/bin/env node
import { parseBridgeArgs, runBridge } from "../src/bridge.mjs";

const args = parseBridgeArgs(process.argv.slice(2));

async function* stdinLines() {
  process.stdin.setEncoding("utf8");
  let buffer = "";
  for await (const chunk of process.stdin) {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      yield line.endsWith("\n") ? line : `${line}\n`;
    }
  }
  if (buffer) yield buffer;
}

const code = await runBridge({ ...args, readLine: stdinLines });
process.exit(code);
