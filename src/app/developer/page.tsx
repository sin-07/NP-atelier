"use client"

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  Copy,
  Check,
  Cpu,
  GraduationCap,
  Mail,
  MessageSquare,
  Sparkles,
  Terminal,
  ThumbsUp,
} from 'lucide-react'
import { BrandTitle } from '../../components/BrandTypography'
import { useMarketplace } from '../../context/MarketplaceContext'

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

type ProjectCategory = 'All' | 'Full-Stack MERN' | 'Financial Tech' | 'APIs & Systems'
type ConsoleMode = 'stack' | 'index' | 'credentials'

const ENGINEERING_PROJECTS = [
  {
    num: '01',
    category: 'Financial Tech' as const,
    categories: ['Full-Stack MERN', 'Financial Tech', 'APIs & Systems'] as ProjectCategory[],
    badge: 'Live Market API',
    title: 'TradeXpert — Multi-Asset Trading Platform',
    subtitle: 'Full-Stack Trading Engine',
    stack: ['React.js', 'Node.js', 'Express.js', 'Yahoo Finance API', 'MongoDB', 'JWT'],
    summary:
      'Developed a multi-asset trading platform supporting Indian, US, and cryptocurrency markets. Integrated Yahoo Finance API to fetch real-time stock data, live prices, and market analytics with buy/sell order functionality and portfolio tracking.',
  },
  {
    num: '02',
    category: 'Full-Stack MERN' as const,
    categories: ['Full-Stack MERN', 'APIs & Systems'] as ProjectCategory[],
    badge: 'Fleet & JWT Auth',
    title: 'Rental Car Booking & Fleet Management',
    subtitle: 'Full-Stack Vehicle Platform',
    stack: ['Node.js', 'Express.js', 'React.js', 'Cloudinary', 'JWT Auth'],
    summary:
      'Implemented vehicle listing with pickup/return locations, date & time selection, and real-time availability check. Built an authenticated admin panel to add, update, and remove cars, view bookings, and manage users.',
  },
  {
    num: '03',
    category: 'Full-Stack MERN' as const,
    categories: ['Full-Stack MERN'] as ProjectCategory[],
    badge: 'MERN Production',
    title: 'Raven Tutorials — Institute Management',
    subtitle: 'MERN Administrative Portal',
    stack: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Cloudinary'],
    summary:
      'Engineered a full-stack MERN application to digitize student management and marketing for Raven Tutorials institute. Created secure admin dashboard for student records, attendance, and dynamic React student portal for course materials.',
  },
  {
    num: '04',
    category: 'APIs & Systems' as const,
    categories: ['APIs & Systems'] as ProjectCategory[],
    badge: 'OOPs & System Design',
    title: 'High-Performance Backend & RESTful APIs',
    subtitle: 'Scalable Microservices & OOPs',
    stack: ['Java', 'Python', 'Node.js', 'OOPs Architecture', 'MongoDB Indexing'],
    summary:
      'Engineered high-performance backend systems utilizing OOPs principles in Java and Python. Designed robust RESTful APIs, optimized MongoDB schemas and indexing, and implemented secure JWT-based authentication pipelines.',
  },
]

const CAPABILITY_MATRIX = [
  {
    label: 'Front-end',
    tagline: 'High Performance & UI/UX',
    skills: [
      'React.js / Next.js',
      'JavaScript (ES6+) & TypeScript',
      'HTML5 & CSS3',
      'Dynamic UI/UX Architecture',
      'Responsive Web Design',
      'State Management',
    ],
  },
  {
    label: 'Back-end',
    tagline: 'Scalable APIs & Microservices',
    skills: [
      'Node.js & Express.js',
      'Java SE & Python',
      'RESTful APIs & System Design',
      'OOPs Architecture',
      'JWT Authentication',
      'Yahoo Finance API',
    ],
  },
  {
    label: 'Styles',
    tagline: 'Modern Responsive Systems',
    skills: [
      'Tailwind CSS',
      'CSS3 Modern Flex & Grid',
      'Responsive Layouts',
      'Interactive UI Animations',
      'Micro-interactions',
    ],
  },
  {
    label: 'Also & Tooling',
    tagline: 'Databases & Deployment',
    skills: [
      'MongoDB & Indexing Optimization',
      'Cloudinary Media Pipelines',
      'Ubuntu (Linux) & Zsh',
      'Git & GitHub Version Control',
      'Visual Studio Code & Eclipse',
    ],
  },
]

const PROCESS_PHASES = [
  {
    step: '01',
    name: 'Architecture',
    title: 'System Design & Schemas',
    desc: 'Analyze business constraints, design normalized/optimized MongoDB database schemas, and map out scalable RESTful API endpoints before writing production code.',
    tags: 'OOPs Principles · System Design · Database Schema',
  },
  {
    step: '02',
    name: 'Backend',
    title: 'RESTful APIs & Security',
    desc: 'Implement secure server controllers with Node.js/Express or Java/Python, enforcing JWT authentication, input validation, and optimized query indexing.',
    tags: 'Node.js · Express.js · JWT · RESTful APIs',
  },
  {
    step: '03',
    name: 'Frontend',
    title: 'Dynamic React.js UI/UX',
    desc: 'Craft responsive, component-driven client interfaces in React.js with real-time state synchronization, clean error boundaries, and accessible interactions.',
    tags: 'React.js · Responsive UI · State Management · Cloudinary',
  },
  {
    step: '04',
    name: 'Deployment',
    title: 'Optimization & CI/CD',
    desc: 'Deploy and optimize full-stack applications with environment security, media management via Cloudinary, and Git-driven version control.',
    tags: 'Ubuntu Linux · Git & GitHub · Production Testing',
  },
]

const ENGINEERING_POSTS = [
  {
    recency: 'Recent',
    project: 'TradeXpert · Multi-Asset Trading Platform',
    likes: 142,
    replies: 19,
    text: 'Thrilled to share my latest full-stack project — TradeXpert! Built a multi-asset trading platform supporting Indian, US, and cryptocurrency markets using Yahoo Finance API real-time price aggregation, JWT portfolio persistence, and responsive React.js analytics.',
  },
  {
    recency: '2mo',
    project: 'Raven Tutorials · Full-Stack MERN Portal',
    likes: 198,
    replies: 24,
    text: 'Led the full-stack engineering of Raven Tutorials student management & marketing platform — from building a secure staff attendance & records dashboard to a real-time student portal backed by MongoDB optimization and Cloudinary asset management.',
  },
  {
    recency: '5mo',
    project: 'Rental Car Booking · Fleet Architecture',
    likes: 175,
    replies: 14,
    text: 'Engineered a Rental Car Web Platform featuring real-time availability scheduling, location-based pickup/return algorithms, JWT security, and an admin management portal for vehicle fleets.',
  },
]

const EASE_OUT = [0.22, 1, 0.36, 1] as const

export default function DeveloperPage() {
  const { branding } = useMarketplace()
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>('All')
  const [consoleMode, setConsoleMode] = useState<ConsoleMode>('stack')
  const [copiedEmail, setCopiedEmail] = useState(false)

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return ENGINEERING_PROJECTS
    return ENGINEERING_PROJECTS.filter((p) => p.categories.includes(selectedCategory))
  }, [selectedCategory])

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText('aniket.singh07vs@gmail.com')
    setCopiedEmail(true)
    setTimeout(() => setCopiedEmail(false), 2000)
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#F5EFE5] via-[#F7F3EC] to-[#F5F0E8] text-[#141210] pb-24">
      {/* Subtle Warm Blueprint Dot Grid & Ambient Gold Wash (Zero fixed repaint or blur-3xl) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(rgba(140, 109, 70, 0.2) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(212,175,120,0.22) 0%, rgba(212,175,120,0) 70%)',
        }}
      />

      {/* Minimal Sticky Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[rgba(122,91,50,0.2)] bg-[#F5F0E8]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 text-xs font-bold text-[#141210] hover:text-[#7A5B32] transition"
            >
              <ArrowLeft className="h-4 w-4 text-[#7A5B32] transition-transform group-hover:-translate-x-1" />
              <span>Storefront</span>
            </Link>

            <div className="hidden sm:block h-4 w-px bg-[rgba(122,91,50,0.22)]" />

            <span className="hidden sm:inline-flex items-center text-lg font-bold tracking-tight text-[#141210]">
              <BrandTitle siteName={branding?.siteName || 'NP Atelier'} />
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C4D3C]">
            <a href="#projects" className="hover:text-[#141210] transition">
              Works
            </a>
            <a href="#capabilities" className="hover:text-[#141210] transition">
              Stack
            </a>
            <a href="#journey" className="hover:text-[#141210] transition">
              Experience
            </a>
            <a href="#journal" className="hover:text-[#141210] transition">
              Certifications
            </a>
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <a
              href="https://github.com/sin-07"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:text-[#7A5B32] transition"
            >
              <GitHubGlyph className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>

            <a
              href="https://linkedin.com/in/aniket-singhh"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:text-[#7A5B32] transition"
            >
              <LinkedInGlyph className="h-3.5 w-3.5" />
              <span>LinkedIn</span>
            </a>

            <a
              href="https://www.knowme.love/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
            >
              <span>knowme.love</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-16 sm:space-y-20">
        {/* 01 / THE ENGINEER HERO & INTERACTIVE CONSOLE */}
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-[rgba(122,91,50,0.22)] items-start">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-50/90 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Available for Work · Full-Stack &amp; Systems
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7A5B32]">
                Java · Python · MERN · ITER &apos;25 · B.Tech CSE
              </span>
            </div>

            <div>
              <h1 className="font-tagline text-4xl sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight text-[#141210] leading-[1.05]">
                Aniket <span className="italic font-normal text-gold-gradient">Singh</span>
              </h1>
              <p className="mt-2 font-tagline italic text-xl sm:text-2xl text-[#7A5B32]">
                Dedicated Full-Stack Engineer · Concept to Production
              </p>
            </div>

            <p className="text-sm sm:text-base text-[#3B3026] leading-relaxed max-w-2xl">
              Aniket Singh is an innovative Software Engineer with hands-on experience in{' '}
              <strong className="font-bold text-[#141210]">Java, Python, and MERN stack</strong>{' '}
              development, building scalable high-performance backend systems and responsive UI.
              Every software project deserves better than an assembly of disconnected blocks — direct engineering ownership from first code commit to cloud launch.
            </p>

            {/* Unboxed Stat Strip */}
            <div className="grid grid-cols-3 divide-x divide-[rgba(122,91,50,0.22)] border-t border-b border-[rgba(122,91,50,0.2)] py-4">
              <div className="pr-4">
                <p className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">3+</p>
                <p className="text-[11px] font-semibold text-[#5C4D3C] mt-0.5">
                  Years engineering across React, TS &amp; APIs
                </p>
              </div>
              <div className="px-4">
                <p className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">2++</p>
                <p className="text-[11px] font-semibold text-[#5C4D3C] mt-0.5">
                  Years full-stack MERN &amp; systems delivery
                </p>
              </div>
              <div className="pl-4">
                <p className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">100%</p>
                <p className="text-[11px] font-semibold text-[#5C4D3C] mt-0.5">
                  Clean, tested code &amp; craftsmanship
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://www.knowme.love/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary py-3 px-6 text-xs font-bold inline-flex items-center gap-2 shadow-sm"
              >
                <span>Visit Portfolio (knowme.love)</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(122,91,50,0.3)] bg-[#FCF9F4] px-5 py-3 text-xs font-bold text-[#141210] hover:bg-[#EFE8DC] transition cursor-pointer"
              >
                {copiedEmail ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#7A5B32]" />
                )}
                <span>{copiedEmail ? 'Email Copied!' : 'aniket.singh07vs@gmail.com'}</span>
              </button>
            </div>
          </motion.div>

          {/* Right Column: Interactive Warm Architectural Stack Blueprint (Zero Black Background) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: EASE_OUT }}
            className="lg:col-span-5 space-y-5"
          >
            <div className="border-l-2 border-[#B68D52] bg-[#FCF9F4]/95 p-5 sm:p-6 shadow-[0_14px_34px_rgba(72,54,30,0.06)] font-mono text-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.18)] pb-3 text-[11px]">
                <span className="inline-flex items-center gap-2 font-bold text-[#141210]">
                  <Terminal className="h-3.5 w-3.5 text-[#7A5B32]" />
                  <span>aniket@engineer: ~/architecture</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  zsh · system-active
                </span>
              </div>

              {/* Interactive Terminal Mode Pills */}
              <div className="flex flex-wrap gap-1.5 font-sans">
                {[
                  { id: 'stack', label: '--inspect-stack' },
                  { id: 'index', label: '--featured-index' },
                  { id: 'credentials', label: '--credentials' },
                ].map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => setConsoleMode(cmd.id as ConsoleMode)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold font-mono transition cursor-pointer ${
                      consoleMode === cmd.id
                        ? 'bg-[#D4AF78] text-[#141210]'
                        : 'bg-[#EFE8DC]/80 text-[#5C4D3C] hover:text-[#141210]'
                    }`}
                  >
                    {cmd.label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {consoleMode === 'stack' && (
                  <motion.div
                    key="stack"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2.5 text-[11.5px] leading-relaxed text-[#141210]"
                  >
                    <p className="text-[#7A5B32] font-bold">
                      $ aniket --inspect-stack --verbose
                    </p>
                    <p className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Full-Stack Core:</strong> Java SE · Python · MERN (MongoDB, Express, React, Node.js)
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Architecture &amp; OOPs:</strong> System Design, RESTful APIs, JWT Auth, Database Indexing
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Academic Credential:</strong> B.Tech in CSE @ ITER, Siksha &apos;O&apos; Anusandhan
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Deployment Status:</strong> Live on Vercel · MongoDB Atlas Connected
                      </span>
                    </p>
                  </motion.div>
                )}

                {consoleMode === 'index' && (
                  <motion.div
                    key="index"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2 text-[11.5px] text-[#141210]"
                  >
                    <p className="text-[#7A5B32] font-bold">
                      $ ls -la ./featured-works
                    </p>
                    <a
                      href="#projects"
                      className="flex items-center justify-between py-1 border-b border-[#8C6D46]/15 hover:text-[#7A5B32]"
                    >
                      <span>01 TradeXpert Platform</span>
                      <span className="text-[10px] text-[#5C4D3C]">React.js &amp; Yahoo Finance</span>
                    </a>
                    <a
                      href="#projects"
                      className="flex items-center justify-between py-1 border-b border-[#8C6D46]/15 hover:text-[#7A5B32]"
                    >
                      <span>02 Rental Car Booking</span>
                      <span className="text-[10px] text-[#5C4D3C]">MERN &amp; Cloudinary</span>
                    </a>
                    <a
                      href="#projects"
                      className="flex items-center justify-between py-1 hover:text-[#7A5B32]"
                    >
                      <span>03 Raven Tutorials Portal</span>
                      <span className="text-[10px] text-[#5C4D3C]">Full-Stack Institute</span>
                    </a>
                  </motion.div>
                )}

                {consoleMode === 'credentials' && (
                  <motion.div
                    key="credentials"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2 text-[11.5px] text-[#141210]"
                  >
                    <p className="text-[#7A5B32] font-bold">
                      $ aniket --verify-education
                    </p>
                    <p>[2021–2025] B.Tech CSE — ITER, SOA University</p>
                    <p>[2020] Senior Secondary (12th) — BiharSharif</p>
                    <p>[2017] Secondary (10th) — Himalyan Residential School</p>
                    <p className="text-emerald-700 font-bold">
                      Status: Ready for Full-Time / Freelance Engineering
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="pt-2 border-t border-[rgba(122,91,50,0.16)] flex items-center justify-between text-[10px] text-[#5C4D3C]">
                <span>English · Professional / Fluent</span>
                <span>Patna / Remote · India</span>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 02 / FEATURED ENGINEERING PROJECTS */}
        <section id="projects" className="scroll-mt-24 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                02 / Selected Works (01 – 04)
              </p>
              <h2 className="mt-1 font-tagline text-3xl font-bold text-[#141210]">
                Featured Engineering Projects
              </h2>
              <p className="text-xs text-[#5C4D3C] mt-1 max-w-xl">
                Production-ready applications, developer tools, and scalable systems engineered with clean code and modern component architecture.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['All', 'Full-Stack MERN', 'Financial Tech', 'APIs & Systems'] as ProjectCategory[]).map(
                (cat) => {
                  const active = selectedCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`relative rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'text-[#141210]'
                          : 'bg-[#EFE8DC]/75 text-[#5C4D3C] hover:text-[#141210]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="dev-project-cat-pill"
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-[#D4AF78] shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  )
                }
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((proj) => (
                <motion.article
                  key={proj.num}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  whileHover={{ x: 3 }}
                  className="flex flex-col justify-between border-l-2 border-[#D4AF78] border-b border-[rgba(122,91,50,0.2)] pl-5 pb-6 pt-1 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                        {proj.num} · {proj.badge}
                      </span>
                      <span className="text-[11px] font-bold text-[#5C4D3C]">{proj.subtitle}</span>
                    </div>
                    <h3 className="mt-2 font-tagline text-2xl font-bold text-[#141210]">
                      {proj.title}
                    </h3>
                    <p className="mt-2.5 text-xs sm:text-sm text-[#3B3026] leading-relaxed">
                      {proj.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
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
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#7A5B32] hover:text-[#141210] transition shrink-0"
                    >
                      <span>View Project</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* 03 / TECHNICAL STACK & CAPABILITIES */}
        <section id="capabilities" className="scroll-mt-24 border-t border-[rgba(122,91,50,0.22)] pt-14 space-y-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
              03 / Capabilities &amp; Architecture
            </p>
            <h2 className="mt-1 font-tagline text-3xl font-bold text-[#141210]">
              Technical Stack &amp; Capabilities
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[rgba(122,91,50,0.2)] border-t border-b border-[rgba(122,91,50,0.2)]">
            {CAPABILITY_MATRIX.map((col, idx) => (
              <motion.div
                key={col.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.06, ease: EASE_OUT }}
                className={`py-6 ${
                  idx === 0 ? 'lg:pr-6' : idx === 3 ? 'lg:pl-6' : 'lg:px-6'
                }`}
              >
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#7A5B32]">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>{col.label}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-[#141210]">{col.tagline}</p>
                <ul className="mt-4 space-y-2 text-xs font-medium text-[#3B3026]">
                  {col.skills.map((skill) => (
                    <li key={skill} className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-[#B68D52] shrink-0" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 04 / EXPERIENCE & ACADEMIC JOURNEY */}
        <section id="journey" className="scroll-mt-24 border-t border-[rgba(122,91,50,0.22)] pt-14 space-y-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
              04 / Trajectory &amp; Education
            </p>
            <h2 className="mt-1 font-tagline text-3xl font-bold text-[#141210]">
              Experience &amp; Academic Journey
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 lg:gap-0 lg:divide-x divide-[rgba(122,91,50,0.22)]">
            {/* Work Experience */}
            <div className="lg:col-span-7 lg:pr-10 space-y-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Professional Experience</span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-tagline text-2xl font-bold text-[#141210]">
                    Web Developer (Freelance)
                  </h3>
                  <p className="text-xs font-bold text-[#5C4D3C] mt-0.5">
                    Raven Tutorials · Remote / India
                  </p>
                </div>
                <span className="text-xs font-extrabold text-[#7A5B32]">Jan 2024 – Oct 2024</span>
              </div>

              <p className="text-xs sm:text-sm text-[#3B3026] leading-relaxed border-l-2 border-[#D4AF78] pl-4">
                Engineered a full-stack MERN application to digitize student management and marketing for the institute, improving administrative efficiency.
              </p>

              <ul className="space-y-2.5 text-xs sm:text-sm text-[#3B3026] leading-relaxed">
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
                    Designed and implemented a RESTful API with Node.js and Express.js to ensure robust data handling between the front-end and MongoDB database.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#7A5B32] shrink-0" />
                  <span>
                    Integrated Cloudinary for media assets and course materials with optimized delivery pipelines.
                  </span>
                </li>
              </ul>

              <div className="pt-1 flex flex-wrap gap-2">
                {['Node.js', 'Express.js', 'React.js', 'MongoDB', 'Cloudinary', 'RESTful API', 'JavaScript'].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#8C6D46]/25 bg-[#FCF9F4] px-3 py-1 text-[10px] font-bold text-[#5C4D3C]"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Education */}
            <div className="lg:col-span-5 lg:pl-10 space-y-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Academic Education &amp; Degrees</span>
              </div>

              <div className="divide-y divide-[rgba(122,91,50,0.18)] border-t border-b border-[rgba(122,91,50,0.18)]">
                <div className="py-4 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-tagline text-base font-bold text-[#141210]">
                      B.Tech in Computer Science Engineering
                    </h4>
                    <span className="text-[11px] font-extrabold text-[#7A5B32]">2021 – 2025</span>
                  </div>
                  <p className="text-xs font-semibold text-[#5C4D3C]">
                    ITER, Siksha &apos;O&apos; Anusandhan University · Odisha, India
                  </p>
                  <p className="text-[11px] text-[#5C4D3C] leading-relaxed">
                    Strong focus on OOPs, System Design, Data Structures, Algorithms, and Full-Stack MERN development.
                  </p>
                </div>

                <div className="py-4 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-tagline text-base font-bold text-[#141210]">
                      12th (Senior Secondary)
                    </h4>
                    <span className="text-[11px] font-extrabold text-[#7A5B32]">2020</span>
                  </div>
                  <p className="text-xs font-semibold text-[#5C4D3C]">
                    National High School, BiharSharif · Nalanda, Bihar
                  </p>
                  <p className="text-[11px] text-[#5C4D3C] leading-relaxed">
                    Strong mathematical, computing, and analytical foundation.
                  </p>
                </div>

                <div className="py-4 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-tagline text-base font-bold text-[#141210]">
                      10th (Secondary)
                    </h4>
                    <span className="text-[11px] font-extrabold text-[#7A5B32]">2017</span>
                  </div>
                  <p className="text-xs font-semibold text-[#5C4D3C]">
                    Himalyan Residential School · Patna, Bihar
                  </p>
                  <p className="text-[11px] text-[#5C4D3C] leading-relaxed">
                    Distinction in core sciences and foundational computing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 05 / ENGINEERING DISCIPLINE & JOURNAL / CERTIFICATIONS */}
        <section id="journal" className="scroll-mt-24 border-t border-[rgba(122,91,50,0.22)] pt-14 space-y-12">
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                05 / Engineering Discipline · Four Phases
              </p>
              <h2 className="mt-1 font-tagline text-3xl font-bold text-[#141210]">
                The Engineering Process
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[rgba(122,91,50,0.2)] border-t border-b border-[rgba(122,91,50,0.2)]">
              {PROCESS_PHASES.map((phase, idx) => (
                <div
                  key={phase.step}
                  className={`py-6 flex flex-col justify-between ${
                    idx === 0 ? 'lg:pr-6' : idx === 3 ? 'lg:pl-6' : 'lg:px-6'
                  }`}
                >
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                      {phase.step} · {phase.name}
                    </span>
                    <h3 className="mt-1.5 font-tagline text-lg font-bold text-[#141210]">
                      {phase.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#5C4D3C] leading-relaxed">{phase.desc}</p>
                  </div>
                  <p className="mt-4 pt-3 border-t border-[rgba(122,91,50,0.14)] text-[10px] font-bold text-[#7A5B32]">
                    {phase.tags}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Certification & Engineering Journal Posts */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-[#B68D52] pl-5 py-2">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                  <Award className="h-3.5 w-3.5" />
                  <span>Verified Degree Credential · 2021 – 2025</span>
                </span>
                <h3 className="font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                  B.Tech Degree in Computer Science &amp; Engineering — ITER, Siksha &apos;O&apos; Anusandhan
                </h3>
                <p className="text-xs text-[#5C4D3C]">iter.ac.in · Core Foundations &amp; Engineering Honours</p>
              </div>

              <a
                href="https://www.knowme.love/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A5B32] hover:text-[#141210] underline underline-offset-4 transition"
              >
                <span>View Credential &amp; Portfolio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="grid md:grid-cols-3 gap-8 pt-2">
              {ENGINEERING_POSTS.map((post) => (
                <div
                  key={post.project}
                  className="border-l-2 border-[#D4AF78] pl-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em] text-[#7A5B32]">
                      <span>{post.project}</span>
                      <span>{post.recency}</span>
                    </div>
                    <p className="text-xs text-[#3B3026] leading-relaxed">{post.text}</p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] font-bold text-[#5C4D3C] pt-1">
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="h-3 w-3 text-[#7A5B32]" />
                      {post.likes}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3 w-3 text-[#7A5B32]" />
                      {post.replies} replies
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom Collaboration Callout */}
        <section className="border-t border-b border-[rgba(122,91,50,0.22)] py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Available for full-time engineering &amp; freelance projects</span>
            </p>
            <h2 className="mt-1.5 font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
              Have an ambitious project in mind? Let&apos;s build together.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="mailto:aniket.singh07vs@gmail.com"
              className="btn-primary py-3 px-6 text-xs font-bold inline-flex items-center gap-2 shadow-sm"
            >
              <Mail className="h-4 w-4" />
              <span>Start a Conversation</span>
            </a>
            <a
              href="https://www.knowme.love/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(122,91,50,0.3)] bg-[#FCF9F4] px-5 py-3 text-xs font-bold text-[#141210] hover:bg-[#EFE8DC] transition"
            >
              <span>knowme.love</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>
      </main>
    </div>
  )
}
