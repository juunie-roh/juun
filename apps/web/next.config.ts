import NextBundleAnalyzer from "@next/bundle-analyzer";
import { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import webpack from "webpack";

import packageJson from "./package.json" with { type: "json" };

// get cesium version from the project's package.json
const CESIUM_VERSION = packageJson.dependencies.cesium.replace(/^[\^~]/, "");
// use Cesium's official CDN URL with specified version dynamically
const NEXT_PUBLIC_CESIUM_BASE_URL = `https://cdn.jsdelivr.net/npm/cesium@${CESIUM_VERSION}/Build/Cesium/`;

const isDev = process.env.NODE_ENV === "development";

// CSP domain allowlists grouped by service
const CSP = {
  vercel: {
    scripts: [
      "https://vercel.live",
      "https://*.vercel.live",
      "https://va.vercel-scripts.com",
    ],
    connect: [
      "https://vercel.live",
      "https://*.vercel.live",
      "wss://vercel.live",
      "wss://*.vercel.live",
    ],
    frames: ["https://vercel.live", "https://*.vercel.live"],
  },
  cesium: {
    scripts: ["https://cdn.jsdelivr.net"],
    connect: [
      "https://cdn.jsdelivr.net",
      "https://api.cesium.com",
      "https://assets.ion.cesium.com", // Cesium ion assets
      "https://*.virtualearth.net",
      "http://*.virtualearth.net", // Bing Maps tiles use HTTP
    ],
    workers: ["https://cdn.jsdelivr.net"],
  },
  // Static pages under `public/100days/` are hand-written HTML that predates
  // this app and loads its own vendor assets from CDNs. Permissions are split
  // by directive so jQuery only gets script access and the icon packs only get
  // style/font access, rather than widening every directive for all three.
  hundredDays: {
    scripts: ["https://code.jquery.com"], // day029 jQuery slim
    styles: [
      "https://cdnjs.cloudflare.com", // Font Awesome
      "https://unpkg.com", // Boxicons
    ],
    // Both icon packs pull webfonts from the same origins as their stylesheets.
    fonts: ["https://cdnjs.cloudflare.com", "https://unpkg.com"],
  },
} as const;

// Build CSP directives
const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${[...CSP.cesium.scripts, ...CSP.vercel.scripts, ...CSP.hundredDays.scripts].join(" ")}`,
  `style-src 'self' 'unsafe-inline' ${CSP.hundredDays.styles.join(" ")}`,
  "img-src 'self' data: https:",
  `font-src 'self' data: ${CSP.hundredDays.fonts.join(" ")}`,
  `connect-src 'self' ${[...CSP.vercel.connect, ...CSP.cesium.connect].join(" ")}`,
  `worker-src 'self' blob: ${CSP.cesium.workers.join(" ")}`,
  `frame-src 'self' ${CSP.vercel.frames.join(" ")}`,
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_CESIUM_BASE_URL,
    CESIUM_ION_ACCESS_TOKEN: process.env.CESIUM_ION_ACCESS_TOKEN ?? "",
  },

  // turbopack configuration
  turbopack: {
    rules: {
      "*.svg": { loaders: ["@svgr/webpack"], as: "*.js" },
    },
  },
  // Standalone output is only for the Docker image, which serves the app with
  // `node .next/standalone/apps/web/server.js`. Vercel's builder produces its
  // own serverless output and never reads `.next/standalone`, so building it
  // there is wasted work — and it was failing there with an ENOENT on
  // `.next/next-server.js.nft.json` during the standalone copy step.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  // Explicitly marked packages as server-side external for Turbopack
  serverExternalPackages: [
    "@prisma/client",
    "cesium",
    "@juun-roh/cesium-utils",
  ],
  experimental: {
    // externalDir: true,
    // serverActions: {
    //   allowedOrigins: ["*"],
    // },
    optimizePackageImports: ["lucide-react", "framer-motion", "@radix-ui/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // support old blog slug-based urls redirect to new id-based urls
  redirects() {
    return [
      {
        source: "/blog/yarn-berry",
        destination: "/ko/blog/1",
        permanent: true,
      },
      {
        source: "/blog/npm-packages",
        destination: "/ko/blog/2",
        permanent: true,
      },
      {
        source: "/blog/docker-image-optimization",
        destination: "/ko/blog/3",
        permanent: true,
      },
      {
        source: "/blog/cloud-native",
        destination: "/ko/blog/4",
        permanent: true,
      },
      {
        source: "/blog/bundle-optimization",
        destination: "/ko/blog/5",
        permanent: true,
      },
      {
        source: "/blog/micro-frontend",
        destination: "/ko/blog/6",
        permanent: true,
      },
      {
        source: "/blog/separation-of-concerns",
        destination: "/ko/blog/7",
        permanent: true,
      },
    ];
  },
  rewrites() {
    return {
      // beforeFiles: intercept before static /public files so images are
      // served from the private Blob store (via the proxy route), even though
      // the originals still exist under public/images/blog.
      beforeFiles: [
        {
          source: "/images/:path*",
          destination: "/api/images/:path*",
        },
      ],
      // afterFiles: i18n-wrapped links for static html pages
      afterFiles: [
        { source: "/ko/100days/:path*", destination: "/100days/:path*" },
        { source: "/en/100days/:path*", destination: "/100days/:path*" },
      ],
    };
  },
  // Security Headers
  // @see https://owasp.org/www-project-secure-headers/
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Allows same-origin framing; blocks third-party
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Prevents MIME-sniffing attacks (browser won't guess content types)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Controls referrer info sent to other sites (balances privacy/functionality)
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Restricts browser features (camera, mic, location) from being accessed
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // Forces HTTPS for 2 years, includes subdomains, allows HSTS preload list
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          // Content Security Policy - restricts resource loading to mitigate XSS
          // Development: Report-Only mode (logs violations without blocking)
          // Production: Enforcing mode (blocks violations)
          {
            key: isDev
              ? "Content-Security-Policy-Report-Only"
              : "Content-Security-Policy",
            value: cspDirectives,
          },
        ],
      },
    ];
  },

  // Allow next/image to load Vercel Blob-hosted images (public store)
  // images: {
  //   remotePatterns: [
  //     { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
  //   ],
  // },

  // webpack configuration, for explicit webpack build (with --webpack)
  webpack(config, options) {
    // svg loader
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    config.resolve.fallback = { fs: false };

    // cesium assets using official cdn
    config.plugins.push(
      new webpack.DefinePlugin({
        CESIUM_BASE_URL: JSON.stringify(NEXT_PUBLIC_CESIUM_BASE_URL),
      }),
    );

    // sourcemap settings (webpack only)
    // Development: uses default sourcemaps
    // Production: disabled for security and performance
    if (!options.dev) {
      config.devtool = false;
    }

    return config;
  },
};

const analyze = process.env.ANALYZE === "true";
const withBundleAnalyzer = NextBundleAnalyzer({
  enabled: analyze,
});

const withNextIntl = createNextIntlPlugin({
  experimental: {
    createMessagesDeclaration: "./messages/ko.json",
  },
});

export default withBundleAnalyzer(withNextIntl(nextConfig));
