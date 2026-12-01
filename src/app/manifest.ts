import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NP Atelier — Luxury Handmade Crafts & Exotic Aquatics',
    short_name: 'NP Atelier',
    description:
      'NP Atelier (NP) is India’s curated destination for artisan handmade jewelry, botanical resin art, soy candles, and Acquario Tropicale exotic aquatics.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F0E8',
    theme_color: '#F5F0E8',
    icons: [
      {
        src: 'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796108780/atelier_craft_marketplace/np-atelier-logo.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  }
}
