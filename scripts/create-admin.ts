// Usage: set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then npm run admin:create
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.");
  process.exit(1);
}
if (/[#\s]/.test(ADMIN_PASSWORD)) {
  console.warn(
    "Warning: ADMIN_PASSWORD contains a space or '#'. In .env, wrap it in quotes (ADMIN_PASSWORD=\"...\") or the saved password may differ from what you type at login.",
  );
}
const email = ADMIN_EMAIL.trim().toLowerCase();
const plain = ADMIN_PASSWORD;
const db = new PrismaClient();

async function main() {
  const password = await bcrypt.hash(plain, 12);
  await db.user.upsert({ where: { email }, update: { password }, create: { email, password } });
  console.log(`Admin saved for ${email}. Sign in at /admin/login with this email and your ADMIN_PASSWORD.`);
}

main()
  .catch((err) => {
    console.error(
      "Could not reach the database. Check that Postgres is running (Docker: `docker start darbanat-db`) and that DATABASE_URL in .env is correct.",
    );
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
