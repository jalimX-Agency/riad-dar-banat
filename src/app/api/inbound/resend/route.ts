import { NextResponse } from "next/server";
import { db as prisma } from "@/lib/db";
import { sendMail, houseNotifyEmail } from "@/lib/mail";

/**
 * Resend inbound webhook: when a guest replies to a site e-mail, append the
 * reply to the same admin conversation (matched by sender address).
 * Requires Resend Inbound enabled for the domain (MX records) in Resend.
 */
export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

async function handle(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-webhook-secret") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const data = (payload.data ?? payload) as Record<string, unknown>;
  const fromRaw = String(data.from ?? "");
  const emailMatch = fromRaw.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  const from = emailMatch ? emailMatch[0].toLowerCase() : "";
  const text = String(data.text ?? data.html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!from || !text) return NextResponse.json({ ok: true, skipped: true });

  const candidates = await prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const msg = candidates.find((m) => m.email.toLowerCase() === from);
  if (!msg) return NextResponse.json({ ok: true, skipped: true });

  await prisma.$executeRaw`INSERT INTO "MessageReply" ("id", "messageId", "body", "fromGuest", "sentAt") VALUES (${crypto.randomUUID()}, ${msg.id}, ${text.slice(0, 4000)}, true, now())`;
  await prisma.message.update({ where: { id: msg.id }, data: { readAt: null } });
  try {
    await sendMail(
    await houseNotifyEmail(),
    `Réponse du client — ${msg.name}`,
      `${msg.name} (${from}) a répondu :\n\n${text.slice(0, 1000)}\n\nLire et répondre : https://riaddarbanat.com/admin/messages`,
      from,
    );
  } catch {
    // Notification failure must not lose the guest reply.
  }
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true, v: 3 });
}
