import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const nextCli = require.resolve("next/dist/bin/next");
const mode = process.argv[2] === "start" ? "start" : "dev";
const children = [
  spawn(process.execPath, [nextCli, mode], {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit",
  }),
  spawn(process.execPath, [path.join(process.cwd(), "server/realtime.js")], {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit",
  }),
];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill("SIGTERM");
  }
  setTimeout(() => process.exit(code), 200);
}

for (const child of children) {
  child.on("error", (error) => {
    console.error("Could not start application process:", error.message);
    stop(1);
  });
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error("Application process exited:", code ?? signal);
      stop(code ?? 1);
    }
  });
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
