import type { Metadata } from 'next'
import { SITE_URL } from '../../lib/siteUrl'

export const metadata: Metadata = {
  title: 'Acquario Tropicale — Live Fish, Plakat Bettas & Nature Aquariums',
  description:
    'Explore Acquario Tropicale by NP Atelier (Patna, India) — Captive-bred Royal Blue Discus, Show Bettas, Optiwhite rimless tanks, Walstad habitats, and snail-free tissue plants.',
  alternates: {
    canonical: `${SITE_URL}/acquario-tropicale`,
  },
  openGraph: {
    url: `${SITE_URL}/acquario-tropicale`,
    title: 'Acquario Tropicale | NP Atelier Patna Nature Studio',
    description:
      'Captive-bred exotic fish, Optiwhite rimless tanks & live botanical aquascaping from NP Atelier India.',
  },
}

export default function AcquarioLayout({ children }: { children: React.ReactNode }) {
  return children
}
