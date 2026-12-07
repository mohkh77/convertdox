import type { MetadataRoute } from 'next'
import { TOOL_COUNT_LABEL } from '@/lib/tools'

// Served at /manifest.webmanifest; Next.js adds the <link rel="manifest"> tag automatically.
// Generated (not a static public/manifest.json) so the tool count comes from the registry.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ConvertDox - Free Online Tools',
    short_name: 'ConvertDox',
    description: `${TOOL_COUNT_LABEL} free online tools for PDF, images, AI, calculators, and more`,
    start_url: '/',
    display: 'standalone',
    background_color: '#0F2A4A',
    theme_color: '#E85D04',
    // Same icons as before; "any maskable" is listed as two entries, which the Web Manifest spec treats identically.
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
