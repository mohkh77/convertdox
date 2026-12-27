import type { NextConfig } from "next";

// Background Remover runs ONNX Runtime with several threads only when the page is
// cross-origin isolated. "credentialless" keeps cross-origin fetches (the model from
// Hugging Face) working without extra headers from those hosts.
const crossOriginIsolation = [
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
];

const nextConfig: NextConfig = {
  // pdfjs-dist is only used in the browser (see src/lib/pdf-config.ts); keep it, and its
  // optional Node.js canvas package, out of the server bundle.
  serverExternalPackages: ['pdfjs-dist'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'img.youtube.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
    ],
  },
  async headers() {
    return [
      { source: '/bg-remove', headers: crossOriginIsolation },
      {
        // A worker started by a cross-origin isolated page must send a matching COEP
        // header itself, or Chrome blocks it. Has no effect on ordinary scripts.
        source: '/_next/static/chunks/:path*',
        headers: [{ key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' }],
      },
      {
        // Versioned ONNX Runtime files (public/ort/<version>/) never change.
        source: '/ort/:path*',
        headers: [
          ...crossOriginIsolation,
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        // Versioned pdf.js worker and data files (public/pdfjs/<version>/) never change.
        source: '/pdfjs/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
