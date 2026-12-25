import type { DefaultSession } from "next-auth";
import type { Language, Role, Stream } from "@/types/seatready";

declare module "next-auth" {
  interface User {
    id: string;
    role: Role;
    stream: Stream;
    preferredLanguage: Language;
  }

  interface Session {
    user: {
      id: string;
      role: Role;
      stream: Stream;
      preferredLanguage: Language;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    stream: Stream;
    preferredLanguage: Language;
  }
}
