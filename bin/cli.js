#!/usr/bin/env node
const { spawn } = require("node:child_process");
const path = require("node:path");

const rootDir = path.resolve(__dirname, "..");
console.log("🏠 Menjalankan Kantor AI 3D HD Workspace...");
const child = spawn("npx", ["next", "dev", "-H", "0.0.0.0"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code) => process.exit(code ?? 0));
