// Empties the backend's test database, migrates it, then runs the built backend for the browser tests.
import { execFileSync, spawn } from "node:child_process";
import { createWriteStream, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseEnv } from "node:util";

const backend = path.resolve(import.meta.dirname, process.env.BACKEND_DIR ?? "../../backend");
const env = parseEnv(readFileSync(path.join(backend, ".env"), "utf8"));
const database = env.POSTGRES_TEST_DB;
if (!database) throw new Error("POSTGRES_TEST_DB must be set in the backend .env");
const testUrl = (value) => Object.assign(new URL(value), { pathname: `/${database}` }).toString();
const redis = Object.assign(new URL(env.REDIS_URL), { pathname: "/2" }).toString();

const compose = (...args) =>
  execFileSync("docker", ["compose", "exec", "-T", ...args], { cwd: backend, stdio: "inherit" });
compose(
  "postgres",
  ...["psql", "-q", "-v", "ON_ERROR_STOP=1", "-U", "shiply_owner", "-d", database],
  ...["-c", "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"],
);
compose("redis", "redis-cli", "-n", "2", "flushdb");

const run = {
  ...process.env,
  ...env,
  NODE_ENV: "development",
  PORT: "3100",
  FRONTEND_URL: "http://localhost:3101",
  DATABASE_URL: testUrl(env.DATABASE_URL),
  DATABASE_MIGRATION_URL: testUrl(env.DATABASE_MIGRATION_URL),
  REDIS_URL: redis,
  RATE_LIMIT_ENABLED: "false",
  CLEANUP_ENABLED: "false",
  BCRYPT_COST: "4",
  LOOPS_API_KEY: "",
  NO_COLOR: "1",
};
execFileSync("node", ["scripts/migrate.mjs", "up"], { cwd: backend, env: run, stdio: "inherit" });
execFileSync("pnpm build", { cwd: backend, shell: true, stdio: "inherit" });

const log = createWriteStream(path.join(tmpdir(), "shiply-e2e-backend.log"));
const server = spawn("node", ["dist/main.js"], { cwd: backend, env: run });
for (const stream of [server.stdout, server.stderr]) stream.pipe(log, { end: false });
server.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
