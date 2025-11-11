import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Calendar, HardDrive, Clock, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react'
import { API_ENDPOINTS } from '../config/api'

export default function Player() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [metadata, setMetadata] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showFullDescription, setShowFullDescription] = useState(false)

  useEffect(() => {
    fetchMetadata()
  }, [id])

  const fetchMetadata = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.downloads)
      const downloads = await response.json()
      const video = downloads.find(d => d.id === id)
      setMetadata(video)
    } catch (err) {
      console.error('Failed to fetch metadata:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-(--primary) border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-(--text) text-xl font-medium">Loading video...</p>
        </div>
      </div>
    )
  }

  if (!metadata) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-screen flex flex-col items-center justify-center p-4"
      >
        <div className="glass rounded-3xl p-12 text-center max-w-md">
          <div className="w-20 h-20 bg-(--error)/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-(--error)" />
          </div>
          <h2 className="text-3xl font-bold text-(--text) mb-4">Video not found</h2>
          <p className="text-(--text-secondary) mb-8">
            This video may have been deleted or the link is invalid.
          </p>
          <button
            onClick={() => navigate('/downloads')}
            className="px-8 py-4 bg-linear-to-r from-(--primary) to-(--accent) text-white rounded-xl font-semibold hover:shadow-xl transition-all"
          >
            Back to Downloads
          </button>
        </div>
      </motion.div>
    )
  }

  const videoUrl = API_ENDPOINTS.downloadStream(metadata.filename)
  const sanitizeText = (text) => {
    return text ? text.replace(/[<>]/g, '') : ''
  }

  return (
    <div className="min-h-screen p-6 sm:p-10 pb-28">
      <div className="max-w-6xl mx-auto">
        {/* Back Button - Sticky */}
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/downloads')}
          className="z-50 font-medium shadow-2xl hover:scale-101 transition-all flex items-center gap-1 group"
        >
          <ArrowLeft className="w-10 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="text-lg hidden sm:inline">Back</span>
        </motion.button>

        {/* Video Player Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass overflow-hidden shadow-2xl mb-10"
        >
          <div className="bg-black">
            <video
              controls
              className="w-full aspect-video"
              controlsList="nodownload"
              src={videoUrl}
              style={{ maxHeight: '70vh' }}
            >
              Your browser does not support the video tag.
            </video>
          </div>
        </motion.div>

        {/* Video Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="glass p-10 shadow-xl"
        >
          {/* Title */}
          <h1 className="text-3xl sm:text-4xl font-bold text-(--text) mb-8 leading-tight">
            {sanitizeText(metadata.title)}
          </h1>

          {/* Meta Stats */}
          <div className="flex flex-wrap gap-8 mb-8 pb-8 border-b border-(--border)">
            <div className="flex items-center gap-3 text-(--text-secondary)">
              <Clock className="w-5 h-5 text-(--primary)" />
              <span className="font-medium">
                Duration: <span className="text-(--text)">{formatDuration(metadata.duration)}</span>
              </span>
            </div>
            <div className="flex items-center gap-2 text-(--text-secondary)">
              <HardDrive className="w-5 h-5 text-(--primary)" />
              <span className="font-medium">
                Size: <span className="text-(--text)">{formatSize(metadata.sizeBytes)}</span>
              </span>
            </div>
            <div className="flex items-center gap-2 text-(--text-secondary)">
              <Calendar className="w-5 h-5 text-(--primary)" />
              <span className="font-medium">
                Downloaded: <span className="text-(--text)">{formatDate(metadata.createdAt)}</span>
              </span>
            </div>
          </div>

          {/* Description */}
          {metadata.description && (
            <div>
              <h2 className="text-xl font-bold text-(--text) mb-5 flex items-center gap-2.5">
                Description
              </h2>
              <AnimatePresence mode="wait">
                <motion.div
                  key={showFullDescription ? 'full' : 'truncated'}
                  initial={{ opacity: 0, height: 'auto' }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="bg-(--surface) rounded-xl p-7"
                >
                  <p className={`text-(--text-secondary) whitespace-pre-wrap leading-relaxed ${
                    !showFullDescription ? 'line-clamp-3' : ''
                  }`}>
                    {sanitizeText(metadata.description)}
                  </p>
                </motion.div>
              </AnimatePresence>
              
              {metadata.description.length > 150 && (
                <button
                  onClick={() => setShowFullDescription(!showFullDescription)}
                  className="mt-5 text-(--primary) hover:text-(--primary-dark) font-medium text-sm flex items-center gap-2 transition-colors"
                >
                  {showFullDescription ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      Show less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      Show more
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* No description placeholder */}
          {!metadata.description && (
            <div className="bg-(--surface) rounded-xl p-6 text-center">
              <p className="text-(--text-secondary) italic">No description available</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}

function formatSize(bytes) {
  if (!bytes) return 'Unknown'
  const mb = bytes / (1024 * 1024)
  return mb > 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(2)} MB`
}

function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatDuration(seconds) {
  if (!seconds) return 'Unknown'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return h > 0 
    ? `${h}h ${m}m ${s}s`
    : `${m}m ${s}s`
}
