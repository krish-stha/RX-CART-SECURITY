import type {
  NextConfig,
} from "next";

const isProduction =
  process.env.NODE_ENV ===
  "production";

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:5000/api";

const apiOrigin = (() => {
  try {
    return new URL(apiUrl).origin;
  } catch {
    return "http://localhost:5000";
  }
})();

const paymentOrigins = [
  "https://rc-epay.esewa.com.np",
  "https://dev.khalti.com",
];

const contentSecurityPolicy = [
  "default-src 'self'",

  [
    "script-src",
    "'self'",
    "'unsafe-inline'",
    ...(!isProduction
      ? ["'unsafe-eval'"]
      : []),
  ].join(" "),

  "style-src 'self' 'unsafe-inline'",

  [
    "img-src",
    "'self'",
    "data:",
    "blob:",
    "https:",
  ].join(" "),

  "font-src 'self' data:",

  [
    "connect-src",
    "'self'",
    apiOrigin,
    ...paymentOrigins,
    ...(!isProduction
      ? [
          "ws://localhost:3000",
          "http://localhost:3000",
        ]
      : []),
  ].join(" "),

  [
    "form-action",
    "'self'",
    ...paymentOrigins,
  ].join(" "),

  [
    "frame-src",
    "'self'",
    ...paymentOrigins,
  ].join(" "),

  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",

  ...(isProduction
    ? ["upgrade-insecure-requests"]
    : []),
]
  .join("; ")
  .replace(/\s{2,}/g, " ")
  .trim();

const commonSecurityHeaders = [
  {
    key:
      "Content-Security-Policy",
    value:
      contentSecurityPolicy,
  },
  {
    key:
      "Referrer-Policy",
    value:
      "strict-origin-when-cross-origin",
  },
  {
    key:
      "X-Content-Type-Options",
    value:
      "nosniff",
  },
  {
    key:
      "X-Frame-Options",
    value:
      "DENY",
  },
  {
    key:
      "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(self)",
  },
  {
    key:
      "Cross-Origin-Opener-Policy",
    value:
      "same-origin-allow-popups",
  },
  {
    key:
      "Cross-Origin-Resource-Policy",
    value:
      "same-origin",
  },
  {
    key:
      "X-DNS-Prefetch-Control",
    value:
      "off",
  },
  {
    key:
      "X-Permitted-Cross-Domain-Policies",
    value:
      "none",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,

  async headers() {
    return [
      {
        source:
          "/:path*",

        headers: [
          ...commonSecurityHeaders,

          ...(isProduction
            ? [
                {
                  key:
                    "Strict-Transport-Security",

                  value:
                    "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
