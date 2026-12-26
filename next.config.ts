import type { NextConfig } from "next";

const pages = process.env.GITHUB_PAGES === "1";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "cheerio"],
  images: { unoptimized: true },
  ...(pages
    ? {
        output: "export" as const,
        basePath: "/rot-community",
        trailingSlash: true,
      }
    : {}),
};

export default nextConfig;
