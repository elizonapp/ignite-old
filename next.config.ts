import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://maps.googleapis.com;",
          },
        ],
      },
    ];
  },
  // Ensure static files are copied in standalone mode
  async generateBuildId() {
    return 'build-' + Date.now().toString();
  },
  // Suppress Webpack warnings from node_modules (bree uses dynamic requires)
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Suppress "Critical dependency: the request of a dependency is an expression" warning from bree
      config.ignoreWarnings = [
        { module: /node_modules\/bree/ },
        { message: /Critical dependency: the request of a dependency is an expression/ },
      ];
    }
    return config;
  },
};

export default nextConfig;
