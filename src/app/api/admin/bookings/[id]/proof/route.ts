import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { readProof } from "@/lib/proofs";

export const dynamic = "force-dynamic";

/** The owner opens a guest's deposit proof. Signed-in admins only; the file never has a public URL. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const { id } = await params;
  const proof = await readProof(id);
  if (!proof) return new NextResponse("Aucune preuve envoyée pour cette réservation.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf", "image/heic": "heic" }[proof.info.type] ?? "bin";
  return new NextResponse(Buffer.from(proof.body), {
    headers: {
      "Content-Type": proof.info.type || "application/octet-stream",
      "Content-Disposition": `inline; filename="preuve-${id.slice(-8).toUpperCase()}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
