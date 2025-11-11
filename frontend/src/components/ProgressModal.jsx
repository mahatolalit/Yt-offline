import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Download, AlertCircle } from 'lucide-react'

export default function ProgressModal({ progress, speed, eta, onCancel }) {
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const dialogRef = useRef(null)
  const safeProgress = (() => {
    const n = Number(progress)
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0
  })()

  // lock scroll and manage focus
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const prevActive = document.activeElement
    // focus the dialog
    dialogRef.current?.focus?.()
    return () => {
      document.body.style.overflow = prev
      prevActive?.focus?.()
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (showCancelConfirm) setShowCancelConfirm(false)
        else onCancel?.()
      }
      if (e.key === 'Tab') {
        // very small focus trap: keep focus inside dialogRef
        const el = dialogRef.current
        if (!el) return
        const focusable = el.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showCancelConfirm, onCancel])

  const handleCancelClick = () => setShowCancelConfirm(true)
  const handleConfirmCancel = () => {
    setShowCancelConfirm(false)
    if (typeof onCancel === 'function') onCancel()
  }

  const initialMotion = prefersReduced ? {} : { scale: 0.96, opacity: 0, y: 8 }
  const animateMotion = prefersReduced ? {} : { scale: 1, opacity: 1, y: 0 }

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-6 z-50"
        aria-hidden={false}
      >
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="progress-title"
          aria-describedby="progress-desc"
          initial={initialMotion}
          animate={animateMotion}
          exit={initialMotion}
          transition={{ type: 'spring', stiffness: prefersReduced ? 60 : 120, damping: prefersReduced ? 20 : 16 }}
          className="glass rounded-2xl p-6 sm:p-10 max-w-md w-full shadow-2xl border border-var"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-brand-gradient rounded-xl flex items-center justify-center glow-animate" aria-hidden="true">
                <Download className="w-6 h-6 text-white" aria-hidden="true" />
              </div>
              <div>
                <h2 id="progress-title" className="text-2xl font-bold text-var">Downloading...</h2>
                <p id="progress-desc" className="text-sm text-secondary-var">Please wait</p>
              </div>
            </div>
            <button type="button" aria-label="Close" onClick={handleCancelClick} className="icon-btn">
              <X className="w-5 h-5 text-var" aria-hidden="true" />
            </button>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex justify-between text-sm text-secondary-var mb-3">
              <span className="font-medium">Progress</span>
              <span className="font-bold text-var">{safeProgress.toFixed(1)}%</span>
            </div>

            <div className="w-full bg-(--surface) rounded-full h-4 overflow-hidden shadow-inner">
              <div
                className="h-full relative gradient-animate"
                style={{
                  width: `${safeProgress}%`,
                  background: 'linear-gradient(90deg, var(--primary), var(--accent))',
                  transition: prefersReduced ? 'none' : 'width 300ms ease'
                }}
                aria-hidden="true"
              >
                <div className="absolute inset-0 animate-shimmer" style={{ mixBlendMode: 'overlay' }} />
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="space-y-3 mb-6">
            {speed && (
              <div className="flex justify-between items-center p-4 bg-(--surface) rounded-xl">
                <span className="text-secondary-var font-medium">Download Speed</span>
                <span className="font-bold text-var text-lg">{speed}</span>
              </div>
            )}
            {eta && (
              <div className="flex justify-between items-center p-4 bg-(--surface) rounded-xl">
                <span className="text-secondary-var font-medium">Time Remaining</span>
                <span className="font-bold text-var text-lg">{eta}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCancelClick}
            className="w-full px-6 py-3 border-2 border-(--error) text-(--error) rounded-xl font-semibold hover:bg-(--error) hover:text-white transition-all flex items-center justify-center gap-2.5"
          >
            <X className="w-5 h-5" aria-hidden="true" />
            Cancel Download
          </button>

          <p className="text-center text-secondary-var text-sm mt-4">
            <span aria-hidden="true">🔒</span>
            <span className="sr-only">Secure download in progress</span>
            <span className="ml-2 hidden sm:inline">Secure download in progress</span>
          </p>

          {/* Confirm */}
          {showCancelConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4">
              <div className="glass rounded-xl p-6 max-w-sm mx-auto border border-(--error)">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-(--error)/15 rounded-full flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-(--error)" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-var">Cancel Download?</h3>
                </div>
                <p className="text-secondary-var mb-4">Are you sure you want to cancel this download? This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowCancelConfirm(false)} className="flex-1 px-4 py-2 bg-(--surface) text-var rounded-lg">No, Continue</button>
                  <button type="button" onClick={handleConfirmCancel} className="flex-1 px-4 py-2 bg-(--error) text-white rounded-lg">Yes, Cancel</button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
