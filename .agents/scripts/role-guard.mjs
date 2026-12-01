import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../..");

function allow() {
  process.stdout.write(JSON.stringify({ decision: "allow" }));
}

function deny(reason) {
  process.stdout.write(JSON.stringify({ decision: "deny", reason }));
}

function readRole() {
  const roleFile = path.join(repoRoot, ".my-role");
  if (fs.existsSync(roleFile)) {
    return fs.readFileSync(roleFile, "utf8").trim().toLowerCase();
  }
  if (process.env.TEAM_ROLE) {
    return process.env.TEAM_ROLE.trim().toLowerCase();
  }
  return "";
}

function main() {
  let rawInput = "";
  try {
    rawInput = fs.readFileSync(0, "utf8");
  } catch {
    return allow();
  }

  let payload = {};
  try {
    payload = rawInput ? JSON.parse(rawInput) : {};
  } catch {
    return allow();
  }

  const role = readRole();
  if (!role || role === "lead") {
    return allow();
  }

  const targetPath =
    payload?.toolCall?.args?.Path ||
    payload?.toolCall?.args?.path ||
    "";

  if (!targetPath) {
    return allow();
  }

  const resolvedTarget = path.resolve(repoRoot, targetPath);
  const relative = path.relative(repoRoot, resolvedTarget).replace(/\\/g, "/");

  // Ignore paths outside the repository (e.g. artifact or scratch files)
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return allow();
  }

  const allowedPrefixByRole = {
    backend: "backend/",
    frontend: "frontend/",
  };

  const allowedPrefix = allowedPrefixByRole[role];
  if (!allowedPrefix) {
    return allow();
  }

  if (!relative.startsWith(allowedPrefix)) {
    return deny(
      `Role '${role}' can only edit files inside '${allowedPrefix}'. Attempted to edit '${relative}'. Ask the Team Lead for changes outside '${allowedPrefix}'.`
    );
  }

  return allow();
}

main();
