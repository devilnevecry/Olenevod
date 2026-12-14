// Worker healthcheck: heartbeat file must be fresh (< 3 minutes).
import { statSync } from "node:fs";
import { dirname } from "node:path";

const file = process.env.WORKER_HEARTBEAT_FILE
  || (process.env.DATA_FILE ? `${dirname(process.env.DATA_FILE)}/worker-heartbeat` : "");
if (!file) {
  console.error("WORKER_HEARTBEAT_FILE/DATA_FILE not set");
  process.exit(1);
}
try {
  const ageMs = Date.now() - statSync(file).mtimeMs;
  process.exit(ageMs < 180000 ? 0 : 1);
} catch {
  process.exit(1);
}
