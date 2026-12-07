/**
 * Dev server wrapper.
 *
 * `next dev` treats the first positional argument as a project directory, so
 * extra args (e.g. a hostname forwarded by the environment) crash it with
 * "Invalid project directory". This wrapper always starts `next dev` on
 * 127.0.0.1:3000 and ignores any stray positional arguments.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

const child = spawn(
  process.execPath,
  [nextBin, "dev", "-p", "3000", "-H", "127.0.0.1"],
  { cwd: root, stdio: "inherit" }
);

child.on("error", (err) => {
  console.error("Failed to start dev server", err);
  process.exit(1);
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
