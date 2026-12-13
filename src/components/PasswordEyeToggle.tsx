"use client"

import { useId } from 'react'
import { motion } from 'framer-motion'

export interface PasswordEyeToggleProps {
  visible: boolean
  onToggle: () => void
  isAquatic?: boolean
  className?: string
}

const UPPER_LID_OPEN = 'M2.5 12C5.4 6.5 18.6 6.5 21.5 12'
const UPPER_LID_CLOSED = 'M2.5 12C6 15.6 18 15.6 21.5 12'
const LOWER_LID = 'M2.5 12C6 16.9 18 16.9 21.5 12'

const CLIP_OPEN =
  'M2.5 12C5.4 6.5 18.6 6.5 21.5 12C18.6 16.9 5.4 16.9 2.5 12Z'
const CLIP_CLOSED =
  'M2.5 12C6 15.6 18 15.6 21.5 12C18 15.6 6 15.6 2.5 12Z'

export default function PasswordEyeToggle({
  visible,
  onToggle,
  isAquatic = false,
  className = '',
}: PasswordEyeToggleProps) {
  const uid = useId().replace(/:/g, '')
  const clipId = `eye-clip-${uid}`
  const gradId = `eye-iris-${uid}`

  const accentPrimary = isAquatic ? '#0369A1' : '#9C7338'
  const accentGlow = isAquatic ? '#10B981' : '#D4AF78'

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
            ? 'bg-sky-100/90 text-[#0369A1] ring-1 ring-sky-300/70 focus-visible:ring-sky-500'
            : 'text-[#2C5270] hover:bg-sky-50 hover:text-[#0369A1] focus-visible:ring-sky-500'
          : visible
            ? 'bg-[#EFE5D4] text-[#7A5B32] ring-1 ring-[#B68D52]/40 focus-visible:ring-[#B68D52]'
            : 'text-[#6B5335] hover:bg-[#EFE8DC] hover:text-[#7A5B32] focus-visible:ring-[#B68D52]'
      } ${className}`}
    >
      <motion.span
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        className="grid h-full w-full place-items-center"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[19px] w-[19px] overflow-visible"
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
          <radialGradient id={gradId} cx="45%" cy="42%" r="60%">
            <stop offset="0%" stopColor={accentGlow} />
            <stop offset="100%" stopColor={accentPrimary} />
          </radialGradient>
        </defs>

        {/* Iris, Pupil & Light Glint clipped inside living eyelids */}
        <g clipPath={`url(#${clipId})`}>
          <motion.g
            initial={false}
            animate={{
              y: visible ? 0 : 4.5,
              scale: visible ? 1 : 0.72,
              opacity: visible ? 1 : 0,
            }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '12px 12px' }}
          >
            {/* Outer Shimmering Iris */}
            <circle
              cx="12"
              cy="11.8"
              r="3.75"
              fill={`url(#${gradId})`}
              fillOpacity={0.22}
              stroke={accentPrimary}
              strokeWidth={1.55}
            />
            {/* Deep Pupil (subtle glance toward password text) */}
            <motion.circle
              cx="11.6"
              cy="11.8"
              r="1.65"
              fill={isAquatic ? '#0A2540' : '#141210'}
              animate={{ x: visible ? [0, -0.5, 0] : 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
            {/* Specular Eye Glint */}
            <circle cx="12.75" cy="10.75" r="0.65" fill="#FFFFFF" />
          </motion.g>
        </g>

        {/* Lower Eyelid Contour */}
        <motion.path
          d={LOWER_LID}
          stroke="currentColor"
          strokeWidth={1.65}
          strokeLinecap="round"
          initial={false}
          animate={{ opacity: visible ? 0.85 : 0.25 }}
          transition={{ duration: 0.28 }}
        />

        {/* Upper Eyelid (smoothly arches open / sweeps shut) */}
        <motion.path
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ d: visible ? UPPER_LID_OPEN : UPPER_LID_CLOSED }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Delicate Resting Eyelashes (gracefully appear when eye closes) */}
        <motion.g
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          initial={false}
          animate={{
            opacity: visible ? 0 : 0.85,
            y: visible ? -1.5 : 0,
          }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          <path d="M7.2 14.3L6 16.4" />
          <path d="M12 15.1V17.4" />
          <path d="M16.8 14.3L18 16.4" />
        </motion.g>
      </svg>
      </motion.span>
    </button>
  )
}
