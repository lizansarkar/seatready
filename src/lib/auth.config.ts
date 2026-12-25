import type { NextAuthConfig } from "next-auth";
import type { Language, Role, Stream, StudentStream } from "@/types/seatready";

const VALID_ROLES = new Set<Role>(["STUDENT", "ADMIN"]);
const VALID_STREAMS = new Set<Stream>(["SCIENCE", "COMMERCE", "ARTS", "ALL"]);
const VALID_STUDENT_STREAMS = new Set<StudentStream>(["SCIENCE", "COMMERCE", "ARTS"]);
const VALID_LANGUAGES = new Set<Language>(["BN", "EN"]);

/**
 * Edge-safe NextAuth v5 configuration.
 * MUST NOT import Prisma, bcryptjs, or any Node.js-only modules because
 * `src/middleware.ts` imports this file in the Edge Runtime.
 */
export const authConfig = {
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id ?? token.sub ?? "";
        token.role = VALID_ROLES.has(user.role) ? user.role : "STUDENT";
        token.stream = VALID_STREAMS.has(user.stream) ? user.stream : "COMMERCE";
        token.preferredLanguage = VALID_LANGUAGES.has(user.preferredLanguage)
          ? user.preferredLanguage
          : "BN";
      }

      if (trigger === "update" && session && typeof session === "object") {
        const candidate = session as {
          stream?: unknown;
          preferredLanguage?: unknown;
        };
        if (
          typeof candidate.stream === "string" &&
          VALID_STUDENT_STREAMS.has(candidate.stream as StudentStream)
        ) {
          token.stream = candidate.stream as StudentStream;
        }
        if (
          typeof candidate.preferredLanguage === "string" &&
          VALID_LANGUAGES.has(candidate.preferredLanguage as Language)
        ) {
          token.preferredLanguage = candidate.preferredLanguage as Language;
        }
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        const rawRole = token.role;
        const rawStream = token.stream;
        const rawLang = token.preferredLanguage;
        session.user.id = typeof token.id === "string" ? token.id : token.sub ?? "";
        session.user.role =
          typeof rawRole === "string" && VALID_ROLES.has(rawRole as Role)
            ? (rawRole as Role)
            : "STUDENT";
        session.user.stream =
          typeof rawStream === "string" && VALID_STREAMS.has(rawStream as Stream)
            ? (rawStream as Stream)
            : "COMMERCE";
        session.user.preferredLanguage =
          typeof rawLang === "string" && VALID_LANGUAGES.has(rawLang as Language)
            ? (rawLang as Language)
            : "BN";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
