"use client"

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowUpRight, Code2, Sparkles, Terminal } from 'lucide-react'

const QUICK_WORKS = [
  { num: '01', name: 'TradeXpert Platform', tech: 'React.js · Yahoo Finance' },
  { num: '02', name: 'Rental Car Fleet', tech: 'MERN · Cloudinary · JWT' },
  { num: '03', name: 'Raven Tutorials Portal', tech: 'Full-Stack Institute' },
]

export default function DeveloperSection() {
  const router = useRouter()

  return (
    <section
      id="developer"
      className="relative w-full overflow-hidden border-t border-[#B68D52]/35 bg-gradient-to-r from-[#EFE4D1] via-[#F4ECE0] to-[#F5F0E8] scroll-mt-24 text-[#141210]"
    >
      {/* Subtle Blueprint Dot Grid & Ambient Warm Gold Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(rgba(140, 109, 70, 0.24) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden lg:block absolute right-10 top-1/2 -translate-y-1/2 font-tagline text-[8.5rem] font-bold italic leading-none text-[#8C6D46]/[0.06] tracking-tighter"
      >
        AS
      </div>

      <div className="section-shell relative z-10 py-10 sm:py-12">
        <motion.div
          role="link"
          tabIndex={0}
          onClick={() => router.push('/developer')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              router.push('/developer')
            }
          }}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="group cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-7 border-l-2 border-[#B68D52] pl-5 sm:pl-7 py-2 transition-colors"
        >
          {/* Left Compact Identity & CTA */}
          <div className="space-y-2.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.24em] text-[#7A5B32]">
                <Terminal className="h-3.5 w-3.5 text-[#7A5B32]" />
                <span>Engineering Credit</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-50/90 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Available for Work
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-tagline text-2xl sm:text-3xl font-bold tracking-tight text-[#141210]">
                Developer <span className="italic font-normal text-gold-gradient">Specification</span>
              </h2>
              <span className="text-xs font-semibold text-[#5C4D3C]">
                · Aniket Singh · Java, Python &amp; MERN Stack · ITER &apos;25
              </span>
            </div>

            <p className="text-xs sm:text-[13px] text-[#524436] leading-relaxed">
              Full-stack architecture from system design to live production — explore featured engineering works, live stack blueprint, certifications &amp; trajectory.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link
                href="/developer"
                onClick={(e) => e.stopPropagation()}
                className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm group-hover:shadow-md transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Open Full Developer Showcase</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>

              <a
                href="https://www.knowme.love/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#7A5B32] hover:text-[#141210] underline underline-offset-4 transition"
              >
                <span>knowme.love</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>

              <a
                href="mailto:aniket.singh07vs@gmail.com"
                onClick={(e) => e.stopPropagation()}
                className="text-xs font-semibold text-[#5C4D3C] hover:text-[#141210] transition hidden sm:inline"
              >
                · aniket.singh07vs@gmail.com
              </a>
            </div>
          </div>

          {/* Right Compact Blueprint Teaser Index */}
          <div className="lg:w-[26rem] shrink-0 space-y-3 border-t lg:border-t-0 lg:border-l border-[#8C6D46]/25 pt-4 lg:pt-0 lg:pl-7">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5" />
                <span>Selected Engineering Index</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-700 font-bold">
                2+ Yrs · 04+ Builds
              </span>
            </div>

            <div className="divide-y divide-[#8C6D46]/18">
              {QUICK_WORKS.map((item) => (
                <div
                  key={item.num}
                  className="py-1.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-semibold text-[#141210] group-hover:text-[#7A5B32] transition-colors truncate">
                    <span className="font-mono text-[10px] text-[#7A5B32] mr-2">
                      {item.num}
                    </span>
                    {item.name}
                  </span>
                  <span className="text-[11px] font-medium text-[#5C4D3C] shrink-0">
                    {item.tech}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] font-bold text-[#7A5B32] flex items-center justify-end gap-1 pt-0.5 group-hover:translate-x-1 transition-transform">
              <span>Tap anywhere to inspect full portfolio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
