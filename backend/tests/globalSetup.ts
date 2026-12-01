import { execSync } from "child_process";
import path from "path";

export default async function globalSetup() {
  const backendDir = path.resolve(__dirname, "..");
  execSync("npx prisma db push --force-reset --skip-generate", {
    cwd: backendDir,
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: "file:./test.db",
    },
  });
}