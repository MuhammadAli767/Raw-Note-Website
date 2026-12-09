import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { allowRate, clientKey } from "@/lib/rate-limit";

const dummyHash = "$2b$12$C6UzMDM.H6dfI/f/IKcEe.8Z4wYZ5zS33Mfvl7bW.GJ49JJ2Vd04K";

export const { auth, handlers, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const form = z.object({
          email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
          password: z.string().min(1).max(72).refine(value => Buffer.byteLength(value) <= 72),
        }).safeParse(raw);
        if (!form.success) return null;
        const { email, password } = form.data;
        const ip = clientKey(request.headers);
        if (!(await allowRate("admin-ip", ip, 35, 300_000)) ||
            !(await allowRate("admin-account", email, 8, 300_000))) return null;
        const user = await db.user.findUnique({ where: { email } });
        const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
        if (!valid || user?.role !== "ADMIN") return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
});


