import { cn } from '@/lib/utils'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { LINE_COLORS, LINE_PATHS } from './background-lines-paths'

const pathVariants = {
  initial: { strokeDashoffset: 800, strokeDasharray: '50 800' },
  animate: {
    strokeDashoffset: 0,
    strokeDasharray: '20 800',
    opacity: [0, 1, 1, 0],
  },
}

export function BackgroundLines({
  children,
  className,
  svgOptions,
}: {
  children: ReactNode
  className?: string
  svgOptions?: { duration?: number }
}) {
  return (
    <div
      className={cn(
        'relative h-[20rem] w-full overflow-hidden bg-white dark:bg-slate-950 md:h-screen',
        className,
      )}
    >
      <SVG svgOptions={svgOptions} />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

function SVG({ svgOptions }: { svgOptions?: { duration?: number } }) {
  const duration = svgOptions?.duration ?? 10

  return (
    <motion.svg
      viewBox="0 0 1440 900"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {LINE_PATHS.map((d, idx) => (
        <motion.path
          key={`path-first-${idx}`}
          d={d}
          stroke={LINE_COLORS[idx % LINE_COLORS.length]}
          strokeWidth="2.3"
          strokeLinecap="round"
          variants={pathVariants}
          initial="initial"
          animate="animate"
          transition={{
            duration,
            ease: 'linear',
            repeat: Infinity,
            repeatType: 'loop',
            delay: idx * 0.12,
            repeatDelay: 2 + (idx % 5) * 0.15,
          }}
        />
      ))}
      {LINE_PATHS.map((d, idx) => (
        <motion.path
          key={`path-second-${idx}`}
          d={d}
          stroke={LINE_COLORS[idx % LINE_COLORS.length]}
          strokeWidth="2.3"
          strokeLinecap="round"
          variants={pathVariants}
          initial="initial"
          animate="animate"
          transition={{
            duration,
            ease: 'linear',
            repeat: Infinity,
            repeatType: 'loop',
            delay: idx * 0.12 + 0.5,
            repeatDelay: 2 + (idx % 5) * 0.15,
          }}
        />
      ))}
    </motion.svg>
  )
}
