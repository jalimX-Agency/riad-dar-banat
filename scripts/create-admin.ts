// Usage: set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then npm run admin:create
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.");
  process.exit(1);
}
const email = ADMIN_EMAIL.trim().toLowerCase();
const plain = ADMIN_PASSWORD;
const db = new PrismaClient();

async function main() {
  const password = await bcrypt.hash(plain, 12);
  await db.user.upsert({ where: { email }, update: { password }, create: { email, password } });
  console.log("Admin saved.");
}

main().finally(() => db.$disconnect());
