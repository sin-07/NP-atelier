"use client"

import { useId } from 'react'
import { motion } from 'framer-motion'

export interface PasswordEyeToggleProps {
  visible: boolean
  onToggle: () => void
  isAquatic?: boolean
  className?: string
}

// Asymmetric anatomical eye aperture (subtle tear-duct dip on left, graceful outer sweep on right)
const UPPER_LID_OPEN = 'M2 12.2C4.2 7.2 8.2 5.4 12.4 5.5C16.6 5.6 19.9 7.8 22 11.8'
const UPPER_LID_CLOSED = 'M2 12.2C5.2 15.6 9 16.4 12.4 16.3C16.1 16.2 19.4 14.9 22 11.8'
const LOWER_LID_OPEN = 'M2 12.2C5.1 16.3 8.8 17.4 12.4 17.3C16.3 17.2 19.6 15.4 22 11.8'

const CLIP_OPEN =
  'M2 12.2C4.2 7.2 8.2 5.4 12.4 5.5C16.6 5.6 19.9 7.8 22 11.8C19.6 15.4 16.3 17.2 12.4 17.3C8.8 17.4 5.1 16.3 2 12.2Z'
const CLIP_CLOSED =
  'M2 12.2C5.2 15.6 9 16.4 12.4 16.3C16.1 16.2 19.4 14.9 22 11.8C19.4 14.9 16.1 16.2 12.4 16.3C9 16.4 5.2 15.6 2 12.2Z'

// Delicate radial iris striation angles (degrees)
const IRIS_FIBERS = [0, 45, 90, 135, 180, 225, 270, 315]

export default function PasswordEyeToggle({
  visible,
  onToggle,
  isAquatic = false,
  className = '',
}: PasswordEyeToggleProps) {
  const uid = useId().replace(/:/g, '')
  const clipId = `real-eye-clip-${uid}`
  const irisGradId = `real-eye-iris-${uid}`
  const scleraGradId = `real-eye-sclera-${uid}`
  const lidShadowId = `real-eye-shadow-${uid}`

  const irisCore = isAquatic ? '#2DD4BF' : '#DFB978'
  const irisMid = isAquatic ? '#0284C7' : '#9E7132'
  const irisLimbal = isAquatic ? '#0A3D62' : '#4E3415'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? 'Hide password' : 'Show password'}
      aria-pressed={visible}
      title={visible ? 'Hide password' : 'Show password'}
      className={`group/eye grid h-8 w-8 place-items-center rounded-xl transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 z-10 ${
        isAquatic
          ? visible
            ? 'bg-sky-100/85 text-[#0A2540] ring-1 ring-sky-300/70 focus-visible:ring-sky-500'
            : 'text-[#2C5270] hover:bg-sky-50 hover:text-[#0369A1] focus-visible:ring-sky-500'
          : visible
            ? 'bg-[#EFE5D4]/90 text-[#1E1710] ring-1 ring-[#B68D52]/40 focus-visible:ring-[#B68D52]'
            : 'text-[#5C4730] hover:bg-[#EFE8DC] hover:text-[#1E1710] focus-visible:ring-[#B68D52]'
      } ${className}`}
    >
      <motion.span
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.9 }}
        className="grid h-full w-full place-items-center"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[21px] w-[21px] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <motion.path
                initial={false}
                animate={{ d: visible ? CLIP_OPEN : CLIP_CLOSED }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              />
            </clipPath>

            {/* Spherical Sclera Shading (subtle 3D eyeball depth) */}
            <radialGradient id={scleraGradId} cx="48%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="72%" stopColor="#F6F1EA" />
              <stop offset="100%" stopColor="#DDD2C4" />
            </radialGradient>

            {/* Realistic Multi-Tone Iris Gradient */}
            <radialGradient id={irisGradId} cx="46%" cy="44%" r="58%">
              <stop offset="18%" stopColor={irisCore} />
              <stop offset="68%" stopColor={irisMid} />
              <stop offset="100%" stopColor={irisLimbal} />
            </radialGradient>

            {/* Upper Eyelid Cast Shadow across top of cornea/sclera */}
            <linearGradient id={lidShadowId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141210" stopOpacity="0.22" />
              <stop offset="45%" stopColor="#141210" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#141210" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle Upper Eyelid Crease (orbital fold above open eye) */}
          <motion.path
            d="M4.6 7.4C7.5 4.4 16.5 4.1 19.8 7.5"
            stroke="currentColor"
            strokeWidth={0.85}
            strokeLinecap="round"
            initial={false}
            animate={{
              opacity: visible ? 0.34 : 0,
              y: visible ? 0 : 2.2,
            }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />

          {/* Subtle Eyelash Taper on Outer Upper Corner when open */}
          <motion.g
            stroke="currentColor"
            strokeWidth={1.1}
            strokeLinecap="round"
            initial={false}
            animate={{
              opacity: visible ? 0.72 : 0,
              scale: visible ? 1 : 0.75,
            }}
            transition={{ duration: 0.24 }}
            style={{ transformOrigin: '20px 10px' }}
          >
            <path d="M19.8 9.2L21.3 7.8" />
            <path d="M21.1 10.6L22.5 9.6" />
          </motion.g>

          {/* Clipped 3D Eyeball (Sclera + Iris + Pupil + Dual Catchlights + Lid Shadow) */}
          <g clipPath={`url(#${clipId})`}>
            {/* Sclera Fill */}
            <motion.rect
              x="1"
              y="4"
              width="22"
              height="16"
              fill={`url(#${scleraGradId})`}
              initial={false}
              animate={{ opacity: visible ? 1 : 0 }}
              transition={{ duration: 0.2 }}
            />

            {/* Moving Iris & Pupil Assembly */}
            <motion.g
              initial={false}
              animate={{
                y: visible ? 0 : 4.2,
                x: visible ? -0.35 : 0,
                scale: visible ? 1 : 0.72,
                opacity: visible ? 1 : 0,
              }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '12.3px 11.4px' }}
            >
              {/* Iris Body + Limbal Rim */}
              <circle
                cx="12.3"
                cy="11.4"
                r="4.15"
                fill={`url(#${irisGradId})`}
                stroke={irisLimbal}
                strokeWidth={0.65}
              />

              {/* Subtle Iris Striations */}
              <g stroke="#FFFFFF" strokeOpacity={0.22} strokeWidth={0.45} strokeLinecap="round">
                {IRIS_FIBERS.map((deg) => {
                  const rad = (deg * Math.PI) / 180
                  const x1 = 12.3 + Math.cos(rad) * 2.1
                  const y1 = 11.4 + Math.sin(rad) * 2.1
                  const x2 = 12.3 + Math.cos(rad) * 3.65
                  const y2 = 11.4 + Math.sin(rad) * 3.65
                  return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} />
                })}
              </g>

              {/* Deep Dilated Pupil */}
              <circle cx="12.3" cy="11.4" r="1.85" fill="#0E0C0A" />

              {/* Primary + Secondary Corneal Catchlights */}
              <circle cx="13.45" cy="10.15" r="0.8" fill="#FFFFFF" fillOpacity={0.95} />
              <circle cx="11.15" cy="12.55" r="0.34" fill="#FFFFFF" fillOpacity={0.65} />
            </motion.g>

            {/* Realistic Cast Shadow from Upper Eyelid */}
            <rect x="1" y="5" width="22" height="8" fill={`url(#${lidShadowId})`} />
          </g>

          {/* Subtle Tear-Duct Corner Accents */}
          <motion.circle
            cx="3.5"
            cy="12.15"
            r="0.55"
            fill={isAquatic ? '#0369A1' : '#B8846D'}
            initial={false}
            animate={{ opacity: visible ? 0.45 : 0 }}
            transition={{ duration: 0.2 }}
          />

          {/* Lower Waterline Contour */}
          <motion.path
            d={LOWER_LID_OPEN}
            stroke="currentColor"
            strokeWidth={1.3}
            strokeLinecap="round"
            initial={false}
            animate={{ opacity: visible ? 0.72 : 0.15 }}
            transition={{ duration: 0.28 }}
          />

          {/* Upper Eyelid (Thicker Natural Lash Line Contour) */}
          <motion.path
            stroke="currentColor"
            strokeWidth={1.85}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ d: visible ? UPPER_LID_OPEN : UPPER_LID_CLOSED }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Curved Natural Resting Eyelashes when Closed */}
          <motion.g
            stroke="currentColor"
            strokeWidth={1.25}
            strokeLinecap="round"
            initial={false}
            animate={{
              opacity: visible ? 0 : 0.88,
              y: visible ? -1.4 : 0,
            }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <path d="M5.4 14.3Q4.6 15.7 3.8 16.5" />
            <path d="M8.6 15.7Q8.1 17.3 7.6 18.2" />
            <path d="M12.2 16.3Q12.2 17.9 12.2 18.9" />
            <path d="M15.8 15.8Q16.3 17.3 16.9 18.2" />
            <path d="M19.0 14.3Q19.8 15.6 20.6 16.4" />
          </motion.g>
        </svg>
      </motion.span>
    </button>
  )
}
