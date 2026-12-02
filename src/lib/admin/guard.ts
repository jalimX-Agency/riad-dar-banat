import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/** Call first in every admin page, server action and admin route. */
export async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/admin/login");
  return session.user;
}
