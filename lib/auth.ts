import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = (credentials?.email || "").trim().toLowerCase();
      const password = credentials?.password || "";

      if (!email || password.length < 1) return null;

      const user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
          password: { select: { passwordHash: true } },
        },
      });

      if (!user?.email) return null;
      if (user.status === "blocked") return null;
      if (!user.password?.passwordHash) return null;

      const ok = await bcrypt.compare(password, user.password.passwordHash);
      if (!ok) return null;

      return { id: String(user.id), email: user.email, name: user.name };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers,
  events: {
    async signIn({ user }) {
      if (!user?.id) return;
      try {
        let ip: string | null = null;
        let ua: string | null = null;
        try {
          const { headers } = await import("next/headers");
          const h = await headers();
          const forwarded = h.get("x-forwarded-for");
          ip = forwarded?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
          ua = h.get("user-agent") || null;
        } catch {
          // headers() may fail in some NextAuth contexts
        }
        const uid = typeof user.id === "number" ? user.id : parseInt(String(user.id ?? ""), 10);
        if (!isNaN(uid)) {
          await prisma.userLoginHistory.create({
            data: { userId: uid, ip, userAgent: ua },
          });
          await prisma.user.update({
            where: { id: uid },
            data: { lastLoginAt: new Date() },
          });
        }
      } catch {
        // Don't block login if history/log update fails
      }
    },
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const sub = token.sub;
        (session.user as { id?: number }).id =
          typeof sub === "number" ? sub : typeof sub === "string" ? parseInt(sub, 10) : undefined;
        session.user.email =
          typeof token.email === "string" ? token.email : session.user.email;
        session.user.name =
          typeof token.name === "string" ? token.name : session.user.name;
      }
      return session;
    },
  },
};
