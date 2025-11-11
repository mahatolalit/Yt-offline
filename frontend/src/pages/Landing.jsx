import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, CheckCircle2, XCircle, Shield, Download, Zap, Lock } from 'lucide-react'
import ProgressModal from '../components/ProgressModal'
import { API_ENDPOINTS } from '../config/api'

export default function Landing() {
  const [url, setUrl] = useState('')
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadId, setDownloadId] = useState(null)
  const [progress, setProgress] = useState(0)
  const [speed, setSpeed] = useState('')
  const [eta, setEta] = useState('')
  const [error, setError] = useState('')
  const [urlValid, setUrlValid] = useState(null) // null, true, or false
  const navigate = useNavigate()

  // Real-time URL validation
  useEffect(() => {
    if (!url.trim()) {
      setUrlValid(null)
      return
    }

    const patterns = [
      /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/,
      /^(https?:\/\/)?(www\.)?youtube\.com\/watch\?v=[\w-]+/,
      /^(https?:\/\/)?(www\.)?youtu\.be\/[\w-]+/
    ]
    
    const isValid = patterns.some(pattern => pattern.test(url))
    setUrlValid(isValid)
  }, [url])

  useEffect(() => {
    if (!isDownloading) return

    const eventSource = new EventSource(API_ENDPOINTS.downloadEvents)

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data)

      if (data.type === 'progress') {
        setProgress(data.progressPercent)
        setSpeed(data.speed)
        setEta(data.eta)
      } else if (data.type === 'completed') {
        setIsDownloading(false)
        eventSource.close()
        setTimeout(() => {
          navigate('/downloads')
        }, 1000)
      } else if (data.type === 'error') {
        setError(data.message)
        setIsDownloading(false)
        eventSource.close()
      }
    }

    eventSource.onerror = () => {
      console.error('SSE connection error')
      eventSource.close()
    }

    return () => {
      eventSource.close()
    }
  }, [isDownloading, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!url.trim() || !urlValid) {
      setError('Please enter a valid YouTube URL')
      return
    }

    try {
      const response = await fetch(API_ENDPOINTS.download, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      })

      const data = await response.json()

      if (response.status === 409) {
        setError('Another download is in progress. Please wait.')
        return
      }

      if (!response.ok) {
        setError(data.error || 'Failed to start download')
        return
      }

      setDownloadId(data.downloadId)
      setIsDownloading(true)
      setProgress(0)
    } catch (err) {
      setError('Network error. Please check if the backend is running.')
    }
  }

  const handleCancel = async () => {
    if (downloadId) {
      try {
        await fetch(API_ENDPOINTS.downloadCancel(downloadId), {
          method: 'POST',
        })
      } catch (err) {
        console.error('Cancel failed:', err)
      }
    }
    setIsDownloading(false)
    setDownloadId(null)
    setProgress(0)
    setUrl('')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-8 relative overflow-hidden">
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-linear-to-br from-(--primary) via-purple-600 to-pink-600 opacity-10 -z-10" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM5Q0EzQUYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDE4YzAtMyAzLTYgNi02czYgMyA2IDYtMyA2LTYgNi02LTMtNi02em0wIDI0YzAtMyAzLTYgNi02czYgMyA2IDYtMyA2LTYgNi02LTMtNi02em0tMjQgMGMwLTMgMy02IDYtNnM2IDMgNiA2LTMgNi02IDYtNi0zLTYtNnptMC0yNGMwLTMgMy02IDYtNnM2IDMgNiA2LTMgNi02IDYtNi0zLTYtNnoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-5 -z-10" />

      <div className="max-w-3xl w-full">
        {/* Logo and Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="inline-flex items-center justify-center w-24 h-24 bg-linear-to-br from-(--primary) to-(--accent) rounded-3xl shadow-2xl mb-8 glow-animate"
          >
            <Download className="w-12 h-12 text-white" />
          </motion.div>
          
          <h1 className="text-5xl sm:text-6xl font-bold text-(--text) mb-6">
            YT Offline
          </h1>
          <p className="text-lg text-(--text-secondary) mb-8">
            Download YouTube videos for offline viewing
          </p>
          
          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-(--text-secondary)">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-(--accent)" />
              <span>Secure Downloads</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-(--accent)" />
              <span>Privacy First</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Zap className="w-4 h-4 text-(--accent)" />
              <span>Lightning Fast</span>
            </div>
          </div>
        </motion.div>

        {/* Input Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          onSubmit={handleSubmit}
          className="mb-8"
        >
          <div className="glass rounded-2xl p-10 shadow-2xl">
            <div className="relative">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste YouTube URL here..."
                disabled={isDownloading}
                className="w-full px-6 py-4 pr-32 text-lg rounded-xl bg-(--surface) text-(--text) placeholder-(--text-secondary) border-2 border-(--border) focus:border-(--primary) focus:outline-none disabled:opacity-50 transition-all"
              />
              
              {/* URL Validation Indicator */}
              <div className="absolute right-20 top-1/2 -translate-y-1/2">
                <AnimatePresence>
                  {urlValid === true && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                    >
                      <CheckCircle2 className="w-6 h-6 text-(--accent)" />
                    </motion.div>
                  )}
                  {urlValid === false && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                    >
                      <XCircle className="w-6 h-6 text-(--error)" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isDownloading || !urlValid}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-linear-to-r from-(--primary) to-(--accent) text-white rounded-lg font-semibold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all group"
              >
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </motion.form>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass border-2 border-(--error) text-(--text) px-6 py-4 rounded-xl mb-6 flex items-center gap-3"
            >
              <XCircle className="w-5 h-5 text-(--error) shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info Cards */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10"
        >
          <div className="glass rounded-xl p-7 text-center">
            <div className="text-4xl mb-3">🎥</div>
            <div className="text-sm text-(--text-secondary)">
              HD Quality
            </div>
          </div>
          <div className="glass rounded-xl p-7 text-center">
            <div className="text-4xl mb-3">⚡</div>
            <div className="text-sm text-(--text-secondary)">
              Fast Download
            </div>
          </div>
          <div className="glass rounded-xl p-7 text-center">
            <div className="text-4xl mb-3">📱</div>
            <div className="text-sm text-(--text-secondary)">
              All Devices
            </div>
          </div>
        </motion.div>

        {/* View Downloads Link */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="text-center"
        >
          <button
            onClick={() => navigate('/downloads')}
            className="text-(--text-secondary) hover:text-(--primary) underline text-lg transition-colors font-medium"
          >
            View Downloaded Videos →
          </button>
        </motion.div>
      </div>

      {/* Progress Modal */}
      {isDownloading && (
        <ProgressModal
          progress={progress}
          speed={speed}
          eta={eta}
          onCancel={handleCancel}
        />
      )}
    </div>
  )
}
