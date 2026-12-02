// Without R2, copies the SVG logos to public/media (not committed) so mediaUrl() works locally.
import { cpSync, existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.NEXT_PUBLIC_R2_URL) cpSync("brand/logo/svg", "public/media/brand/logo/svg", { recursive: true });
