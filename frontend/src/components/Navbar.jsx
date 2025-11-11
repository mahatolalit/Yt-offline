import { Link } from 'react-router-dom'
import { Download, Moon, Sun, Settings } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

export default function Navbar() {
  const { theme, toggleTheme } = useTheme()
  const [prefersReduced, setPrefersReduced] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPrefersReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    }
  }, [])

  const initialMotion = prefersReduced ? {} : { y: -12, opacity: 0 }
  const animateMotion = prefersReduced ? {} : { y: 0, opacity: 1 }

  return (
    <motion.nav
      initial={initialMotion}
      animate={animateMotion}
      aria-label="Primary navigation"
      className="sticky top-0 left-0 right-0 z-50 glass border border-var"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" aria-label="YT Offline — Home" className="flex items-center gap-3 group">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform bg-brand-gradient"
            >
              <Download className="w-5 h-5 text-white" />
            </div>

            <span className="text-xl font-bold text-var">YT Offline</span>
          </Link>

          {/* Right - Navigation */}
          <div className="flex items-center gap-3">
            <Link
              to="/downloads"
              aria-current="page"
              className="px-4 py-2 text-var hover:text-(--primary) font-medium transition-colors active:opacity-90"
            >
              Downloads
            </Link>

            <Link
              to="/settings"
              aria-label="Settings"
              className="icon-btn hover-surface transition-colors"
              title="Settings"
            >
              <Settings className="w-5 h-5 text-var" />
            </Link>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              aria-pressed={theme === 'dark'}
              className="icon-btn hover-surface transition-colors"
              title="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-var" />
              ) : (
                <Moon className="w-5 h-5 text-var" />
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.nav>
  )
}
