import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

function resolveSiteUrl(): string {
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) {
    return `https://${process.env.VERCEL_BRANCH_URL}`;
  }
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export default function robots(): MetadataRoute.Robots {
  const baseUrl = resolveSiteUrl().replace(/\/+$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/services", "/quote", "/track", "/contact", "/privacy", "/terms"],
      disallow: ["/admin", "/driver", "/api", "/login"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
