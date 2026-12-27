import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://seatready-public.vercel.app"
  ).replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/exams", "/leaderboard", "/login", "/register"],
        disallow: ["/admin", "/api", "/account", "/dashboard", "/results", "/mistakes", "/exams/*/take"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
