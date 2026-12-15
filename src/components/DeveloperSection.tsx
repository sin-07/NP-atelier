"use client"

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Cpu,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  Sparkles,
  Terminal,
} from 'lucide-react'

function GitHubGlyph({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

function LinkedInGlyph({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  )
}

const PROJECTS = [
  {
    num: '01',
    tag: 'Live Market API',
    title: 'TradeXpert — Multi-Asset Trading Platform',
    subtitle: 'Full-Stack Trading Engine',
    stack: ['React.js', 'Node.js', 'Express.js', 'Yahoo Finance API', 'MongoDB'],
    summary:
      'Multi-asset trading platform supporting Indian, US, and cryptocurrency markets with real-time stock data via Yahoo Finance API, interactive analytics, buy/sell orders, and portfolio tracking.',
  },
  {
    num: '02',
    tag: 'Fleet & JWT Auth',
    title: 'Rental Car Booking & Fleet Management',
    subtitle: 'Full-Stack Vehicle Platform',
    stack: ['Node.js', 'Express.js', 'React.js', 'Cloudinary', 'JWT Auth'],
    summary:
      'Location-based pickup/return scheduling with date & time selection, real-time vehicle availability checks, and an authenticated admin dashboard for fleet, booking, and user operations.',
  },
  {
    num: '03',
    tag: 'MERN Production',
    title: 'Raven Tutorials — Institute Management',
    subtitle: 'MERN Administrative Portal',
    stack: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Cloudinary'],
    summary:
      'Full-stack MERN platform digitizing student management and marketing — featuring a secure staff dashboard for records & attendance alongside a dynamic React student portal for course materials.',
  },
  {
    num: '04',
    tag: 'OOPs & System Design',
    title: 'High-Performance Backend & RESTful APIs',
    subtitle: 'Scalable Microservices & OOPs',
    stack: ['Java', 'Python', 'Node.js', 'MongoDB Indexing', 'System Design'],
    summary:
      'High-performance backend services built with OOPs principles in Java and Python, optimized MongoDB schemas & indexing, and hardened JWT authentication pipelines.',
  },
]

const STACK_COLUMNS = [
  {
    title: 'Front-end & UI Systems',
    subtitle: 'High Performance & Micro-Interactions',
    items: [
      'React.js & Next.js',
      'TypeScript & JavaScript (ES6+)',
      'Tailwind CSS & CSS3 Grid/Flex',
      'HTML5 & Responsive Web Design',
      'Component Architecture & State',
      'Interactive UI Animations',
    ],
  },
  {
    title: 'Back-end & System Architecture',
    subtitle: 'Scalable APIs & OOPs Engineering',
    items: [
      'Java SE & Python',
      'Node.js & Express.js',
      'RESTful APIs & Microservices',
      'OOPs Architecture & System Design',
      'JWT Authentication & Security',
      'Yahoo Finance API Integration',
    ],
  },
  {
    title: 'Data, Cloud & Tooling',
    subtitle: 'Craftsmanship to Production Launch',
    items: [
      'MongoDB Atlas & Query Indexing',
      'Cloudinary Media Pipelines',
      'Ubuntu (Linux) & Zsh',
      'Git & GitHub Version Control',
      'Vercel Cloud Deployments',
      'VS Code & Eclipse IDE',
    ],
  },
]

const EDUCATION = [
  {
    period: '2021 – 2025',
    degree: 'B.Tech in Computer Science & Engineering',
    school: "ITER, Siksha 'O' Anusandhan University · Odisha, India",
    detail:
      'Core focus on OOPs, System Design, Data Structures, Algorithms, and Full-Stack MERN development.',
  },
  {
    period: '2020',
    degree: '12th (Senior Secondary)',
    school: 'National High School, BiharSharif · Nalanda, Bihar',
    detail:
      'Completed Senior Secondary with strong mathematical, analytical, and computing foundations.',
  },
  {
    period: '2017',
    degree: '10th (Secondary)',
    school: 'Himalyan Residential School · Patna, Bihar',
    detail: 'Completed secondary education with distinction in science, math, and computing.',
  },
]

export default function DeveloperSection() {
  const [activeTab, setActiveTab] = useState<'experience' | 'projects' | 'stack'>('experience')

  return (
    <section
      id="developer"
      className="relative w-full overflow-hidden border-t-2 border-[#B68D52]/35 bg-gradient-to-b from-[#EFE4D1] via-[#F4ECE0] to-[#F5F0E8] scroll-mt-24 text-[#141210]"
    >
      {/* Architectural Warm Blueprint Watermark & Ambient Gold Wash (Zero Black) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(rgba(140, 109, 70, 0.22) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#D4AF78]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:block absolute top-10 right-12 font-tagline text-[11rem] font-bold italic leading-none text-[#8C6D46]/[0.06] tracking-tighter"
      >
        AS
      </div>

      <div className="section-shell relative z-10 py-16 sm:py-24">
        {/* Top Architectural Chapter Divider */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#8C6D46]/25 pb-4">
          <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.26em] text-[#7A5B32]">
            <Sparkles className="h-3.5 w-3.5 text-[#B68D52]" />
            <span>The Architect Behind NP Atelier</span>
          </span>
          <a
            href="https://www.knowme.love/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#7A5B32] hover:text-[#141210] transition inline-flex items-center gap-1"
          >
            <span>Portfolio · knowme.love</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        {/* Top Open-Canvas Developer Masthead + Warm Blueprint Spec */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start pb-10 border-b border-[#8C6D46]/22">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                <Terminal className="h-3.5 w-3.5 text-[#7A5B32]" />
                <span>Full-Stack &amp; Systems Engineer</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-50/90 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Available for Work
              </span>
            </div>

            <h2 className="font-tagline text-3xl sm:text-4xl lg:text-[3rem] font-bold tracking-tight text-[#141210] leading-[1.08]">
              Engineered by{' '}
              <span className="italic font-normal text-gold-gradient">Aniket Singh</span>
            </h2>

            <p className="text-sm sm:text-base text-[#4A3D30] leading-relaxed max-w-2xl">
              Software Engineer with hands-on experience in <strong className="font-semibold text-[#141210]">Java, Python, and MERN stack</strong> development — architecting high-performance backend systems, RESTful APIs, and responsive interfaces from first commit to cloud launch.
            </p>

            <blockquote className="border-l-2 border-[#B68D52] pl-4 text-xs sm:text-[13px] italic text-[#5C4D3C] max-w-xl">
              &ldquo;Every software project deserves better than an assembly of disconnected blocks. Direct engineering ownership from first commit to cloud launch.&rdquo;
            </blockquote>

            {/* Direct Links Row */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="https://www.knowme.love/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary py-2.5 px-5 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <span>knowme.love</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              <Link
                href="/developer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#B68D52] bg-[#FAF6EF] px-4 py-2 text-xs font-bold text-[#141210] hover:bg-[#D4AF78] transition"
              >
                <span>Full Developer Showcase</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>

              <a
                href="https://github.com/sin-07"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#8C6D46]/30 bg-[#FCF9F4]/90 px-4 py-2 text-xs font-bold text-[#141210] hover:border-[#8C6D46] hover:bg-[#EFE8DC] transition"
              >
                <GitHubGlyph className="h-3.5 w-3.5 text-[#7A5B32]" />
                <span>GitHub</span>
              </a>

              <a
                href="https://linkedin.com/in/aniket-singhh"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#8C6D46]/30 bg-[#FCF9F4]/90 px-4 py-2 text-xs font-bold text-[#141210] hover:border-[#8C6D46] hover:bg-[#EFE8DC] transition"
              >
                <LinkedInGlyph className="h-3.5 w-3.5 text-[#7A5B32]" />
                <span>LinkedIn</span>
              </a>

              <a
                href="mailto:aniket.singh07vs@gmail.com"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A5B32] hover:text-[#141210] underline underline-offset-4 transition ml-1"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>aniket.singh07vs@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Right: Warm Parchment Engineering Blueprint + Ledger (No Black Boxes) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="border-l-2 border-[#B68D52]/65 bg-[#FCF9F4]/80 backdrop-blur-sm px-5 py-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#7A5B32] border-b border-[#8C6D46]/18 pb-2">
                <span className="font-bold">aniket@engineer: ~/architecture</span>
                <span className="text-[10px] font-sans font-bold text-emerald-700">
                  zsh · system-active
                </span>
              </div>
              <div className="space-y-1.5 text-[11px] sm:text-xs font-mono text-[#3B3026]">
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#7A5B32] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#141210]">Core:</strong> Java SE · Python · MERN Stack
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#7A5B32] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#141210]">Systems:</strong> OOPs · REST APIs · JWT Auth · Indexing
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#7A5B32] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#141210]">Degree:</strong> B.Tech CSE @ ITER, SOA University
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#141210]">Prod:</strong> Vercel · MongoDB Atlas · Cloudinary
                  </span>
                </p>
              </div>
            </div>

            {/* Open Horizontal Engineering Ledger */}
            <div className="grid grid-cols-3 divide-x divide-[#8C6D46]/25 pt-1">
              <div className="pr-3 text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7A5B32]">
                  Experience
                </p>
                <p className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210] mt-0.5">
                  2+ Yrs
                </p>
              </div>
              <div className="px-3 text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7A5B32]">
                  Projects
                </p>
                <p className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210] mt-0.5">
                  04+
                </p>
              </div>
              <div className="pl-3 text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7A5B32]">
                  Credential
                </p>
                <p className="font-tagline text-xl sm:text-2xl font-bold text-[#141210] mt-1">
                  ITER &apos;25
                </p>
              </div>
            </div>
          </div>
        </div>

      {/* Editorial Underline Tab Navigation */}
      <div className="flex items-center gap-7 sm:gap-10 border-b border-[#8C6D46]/22 overflow-x-auto no-scrollbar">
        {[
          { id: 'experience', label: 'Experience & Education', icon: Briefcase },
          { id: 'projects', label: 'Featured Projects (01–04)', icon: Layers },
          { id: 'stack', label: 'Tech Stack & Capabilities', icon: Code2 },
        ].map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`relative py-4 text-xs font-bold tracking-wide inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition cursor-pointer focus:outline-none ${
                isActive ? 'text-[#141210]' : 'text-[#5C4D3C] hover:text-[#141210]'
              }`}
            >
              <tab.icon className={`h-3.5 w-3.5 ${isActive ? 'text-[#7A5B32]' : 'text-[#7A5B32]/65'}`} />
              <span>{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="dev-section-active-tab"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#7A5B32]"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Professional Experience & Academic Education */}
      {activeTab === 'experience' && (
        <div className="pt-8 sm:pt-10 grid lg:grid-cols-12 gap-10 lg:gap-0 lg:divide-x divide-[#8C6D46]/22">
          {/* Left: Work Experience */}
          <div className="lg:col-span-7 lg:pr-10 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                  Professional Experience
                </p>
                <h3 className="mt-1 font-tagline text-2xl font-bold text-[#141210]">
                  Web Developer (Freelance)
                </h3>
                <p className="text-xs font-bold text-[#5C4D3C] mt-0.5">
                  Raven Tutorials · Remote / India
                </p>
              </div>
              <span className="text-xs font-extrabold text-[#7A5B32]">
                Jan 2024 – Oct 2024
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#524436] leading-relaxed border-l-2 border-[#D4AF78] pl-4">
              Engineered a full-stack MERN application to digitize student management and marketing for the institute, improving administrative efficiency across staff and students.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#3B3026] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#7A5B32] shrink-0" />
                <span>
                  Developed a secure admin dashboard for staff to manage student records, track attendance, and update course information seamlessly.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#7A5B32] shrink-0" />
                <span>
                  Built a dynamic student portal using React.js to access course materials, view grades, and communicate with instructors.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#7A5B32] shrink-0" />
                <span>
                  Designed and implemented a RESTful API with Node.js and Express.js for robust data handling with MongoDB database optimization.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#7A5B32] shrink-0" />
                <span>
                  Integrated Cloudinary for media assets and course materials with optimized delivery pipelines.
                </span>
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap gap-2">
              {['Node.js', 'Express.js', 'React.js', 'MongoDB', 'Cloudinary', 'RESTful API', 'JavaScript'].map(
                (tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-[#8C6D46]/25 bg-[#FCF9F4] px-3 py-1 text-[10px] font-bold text-[#5C4D3C]"
                  >
                    {tech}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Right: Academic Credentials */}
          <div className="lg:col-span-5 lg:pl-10 space-y-5">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#7A5B32]" />
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                Academic Education &amp; Credentials
              </p>
            </div>

            <div className="divide-y divide-[#8C6D46]/18 border-t border-b border-[#8C6D46]/18">
              {EDUCATION.map((edu) => (
                <div key={edu.degree} className="py-4 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-tagline text-base font-bold text-[#141210]">
                      {edu.degree}
                    </h4>
                    <span className="text-[11px] font-extrabold text-[#7A5B32] shrink-0">
                      {edu.period}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#5C4D3C]">{edu.school}</p>
                  <p className="text-[11px] text-[#5C4D3C]/90 leading-relaxed pt-0.5">
                    {edu.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[#5C4D3C] font-medium">
                Live Portfolio &amp; Insights
              </span>
              <a
                href="https://www.knowme.love/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#7A5B32] hover:text-[#141210] underline underline-offset-4 transition"
              >
                <span>Explore Full Dossier on knowme.love</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Featured Engineering Projects */}
      {activeTab === 'projects' && (
        <div className="pt-8 sm:pt-10 grid md:grid-cols-2 gap-x-10 gap-y-8">
          {PROJECTS.map((proj) => (
            <article
              key={proj.num}
              className="flex flex-col justify-between border-l-2 border-[#D4AF78]/80 border-b border-[#8C6D46]/18 pl-5 pb-5 pt-1"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                    {proj.num} · {proj.tag}
                  </span>
                  <span className="text-[11px] font-bold text-[#5C4D3C]">{proj.subtitle}</span>
                </div>
                <h3 className="mt-2 font-tagline text-xl font-bold text-[#141210]">
                  {proj.title}
                </h3>
                <p className="mt-2 text-xs sm:text-[13px] text-[#524436] leading-relaxed">
                  {proj.summary}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {proj.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full bg-[#EFE8DC] px-2.5 py-0.5 text-[10px] font-bold text-[#5C4D3C]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <a
                  href="https://www.knowme.love/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A5B32] hover:text-[#141210] transition shrink-0"
                >
                  <span>knowme.love</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Tab 3: Technical Stack & Architecture */}
      {activeTab === 'stack' && (
        <div className="pt-8 sm:pt-10 space-y-8">
          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#8C6D46]/22">
            {STACK_COLUMNS.map((col, idx) => (
              <div
                key={col.title}
                className={`py-5 first:pt-0 md:py-0 ${
                  idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'
                }`}
              >
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#7A5B32]">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>{col.subtitle}</span>
                </div>
                <h3 className="mt-1.5 font-tagline text-xl font-bold text-[#141210]">
                  {col.title}
                </h3>
                <ul className="mt-4 space-y-2 text-xs font-semibold text-[#3B3026]">
                  {col.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-[#B68D52]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-[#8C6D46]/20 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C4D3C]">
            <span>
              <strong className="font-bold text-[#141210]">Engineering Process:</strong>{' '}
              01 Discover → 02 Design → 03 Engineer → 04 Deploy
            </span>
            <a
              href="mailto:aniket.singh07vs@gmail.com"
              className="inline-flex items-center gap-1.5 font-bold text-[#7A5B32] hover:text-[#141210] underline underline-offset-4 transition"
            >
              <span>Start a Conversation →</span>
            </a>
          </div>
        </div>
      )}
      </div>
    </section>
  )
}
