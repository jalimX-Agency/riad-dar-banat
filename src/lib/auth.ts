import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        let user;
        try {
          user = await db.user.findUnique({ where: { email: credentials.email.trim().toLowerCase() } });
        } catch (err) {
          // Most likely cause locally: Postgres not running or wrong DATABASE_URL.
          console.error("[auth] Database unreachable during sign-in. Check DATABASE_URL in .env and that Postgres is running.", err);
          throw new Error("DB_UNREACHABLE");
        }
        if (!user) {
          console.warn("[auth] Sign-in refused: no admin user with that email. Run `npm run admin:create` after setting ADMIN_EMAIL in .env.");
          return null;
        }
        if (!(await bcrypt.compare(credentials.password, user.password))) {
          console.warn("[auth] Sign-in refused: password mismatch. If you changed ADMIN_PASSWORD in .env, re-run `npm run admin:create`.");
          return null;
        }
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  // JWT: checking a session never queries the database
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/admin/login" },
};
