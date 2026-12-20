import { tmpdir } from "node:os";
import path from "node:path";

export const BACKEND_URL = "http://localhost:3100";
export const FRONTEND_URL = "http://localhost:3101";
/** The backend prints the emails it would send here; the tests read the links from it. */
export const BACKEND_LOG = path.join(tmpdir(), "shiply-e2e-backend.log");
