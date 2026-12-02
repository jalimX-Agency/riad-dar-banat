import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const r2Host = process.env.NEXT_PUBLIC_R2_URL ? new URL(process.env.NEXT_PUBLIC_R2_URL).hostname : undefined;

const nextConfig: NextConfig = {
  images: {
    // Vercel Hobby counts every optimized size and format: WebP only, few sizes, re-optimized once a month at most
    formats: ["image/webp"],
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
    minimumCacheTTL: 2_678_400,
    remotePatterns: r2Host ? [{ protocol: "https", hostname: r2Host }] : [],
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
