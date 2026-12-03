import { db } from "../src/lib/db";

async function main() {
  const m = await db.message.create({
    data: { name: "Test Visiteur", email: "test@example.com", body: "Bonjour, la Suite Banat est-elle libre fin décembre ?", locale: "fr" },
  });
  console.log("created", m.id);
  const count = await db.message.count({ where: { readAt: null } });
  console.log("unread", count);
  await db.message.delete({ where: { id: m.id } });
  console.log("cleaned");
}

main().then(() => process.exit(0));
