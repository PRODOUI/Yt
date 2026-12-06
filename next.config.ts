import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingExcludes: {
    "/*": [
      "./.koora-uploads/**",
      "./.env",
      "./.env.*",
      "./.vercel/**",
      "./docs/**",
      "./scripts/**",
      "./drizzle/**",
      "./supabase/**",
      "./public/history/films/**",
      "./public/downloads/**",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "object-src 'none'; base-uri 'self'; form-action 'self'; frame-src https://www.youtube-nocookie.com",
          },
        ],
      },
    ];
  },
};
export default nextConfig;
