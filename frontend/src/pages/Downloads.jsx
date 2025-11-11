import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Trash2, ArrowLeft, Calendar, HardDrive, Clock, Download, Loader2 } from 'lucide-react'
import { API_ENDPOINTS } from '../config/api'

export default function Downloads() {
  const [downloads, setDownloads] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    fetchDownloads()
  }, [])

  const fetchDownloads = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.downloads)
      const data = await response.json()
      setDownloads(data)
    } catch (err) {
      console.error('Failed to fetch downloads:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id, title) => {
    if (!confirm(`Delete "${title}"?`)) {
      return
    }

    setDeletingId(id)
    try {
      await fetch(API_ENDPOINTS.downloadDelete(id), {
        method: 'DELETE',
      })
      await fetchDownloads()
    } catch (err) {
      console.error('Failed to delete:', err)
    } finally {
      setDeletingId(null)
    }
  }

  const formatSize = (bytes) => {
    if (!bytes) return 'Unknown'
    const mb = bytes / (1024 * 1024)
    return mb > 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(2)} MB`
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    })
  }

  const formatDuration = (seconds) => {
    if (!seconds) return 'Unknown'
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return h > 0 
      ? `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}` 
      : `${m}:${s.toString().padStart(2, '0')}`
  }

  // Calculate total storage used
  const totalSize = downloads.reduce((sum, d) => sum + (d.sizeBytes || 0), 0)

  return (
    <div className="min-h-screen p-6 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-6"
        >
          <div>
            <h1 className="text-4xl font-bold text-(--text) mb-2">
              Downloaded Videos
            </h1>
            <p className="text-(--text-secondary)">
              {downloads.length} {downloads.length === 1 ? 'video' : 'videos'} • {formatSize(totalSize)} total
            </p>
          </div>

          <button
            onClick={() => navigate('/')}
            className="glass px-6 py-3 rounded-xl font-medium transition-all hover:scale-105 flex items-center gap-2 shadow-lg"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
        </motion.div>

        {/* Storage Quota Bar */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          className="glass rounded-2xl p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <HardDrive className="w-5 h-5 text-(--primary)" />
              <span className="font-semibold text-(--text)">Storage Used</span>
            </div>
            <span className="text-sm text-(--text-secondary)">
              {formatSize(totalSize)}
            </span>
          </div>
          <div className="w-full bg-(--surface) rounded-full h-2 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((totalSize / (5 * 1024 * 1024 * 1024)) * 100, 100)}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full bg-linear-to-r from-(--primary) to-(--accent)"
            />
          </div>
        </motion.div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-(--primary) animate-spin mb-4" />
            <p className="text-(--text-secondary) text-lg">Loading videos...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && downloads.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <div className="w-20 h-20 bg-linear-to-br from-(--primary) to-(--accent) rounded-full flex items-center justify-center mx-auto mb-6 opacity-20">
              <Download className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-(--text) mb-2">No downloads yet</h2>
            <p className="text-(--text-secondary) mb-8">Start by downloading a YouTube video</p>
            <button
              onClick={() => navigate('/')}
              className="px-8 py-4 bg-linear-to-r from-(--primary) to-(--accent) text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
            >
              Download Now
            </button>
          </motion.div>
        )}

        {/* Downloads Grid */}
        {!loading && downloads.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence>
              {downloads.map((download, index) => (
                <motion.div
                  key={download.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all group"
                >
                  {/* Thumbnail */}
                  <div className="aspect-video bg-linear-to-br from-purple-500 via-pink-500 to-orange-500 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-black/20" />
                    <Play className="w-16 h-16 text-white opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                    
                    {/* Duration Badge */}
                    {download.duration > 0 && (
                      <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/80 rounded text-white text-xs font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(download.duration)}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    <h3 className="font-bold text-lg mb-4 line-clamp-2 text-(--text) group-hover:text-(--primary) transition-colors">
                      {download.title || 'Untitled Video'}
                    </h3>
                    
                    <div className="space-y-2 mb-5 text-sm text-(--text-secondary)">
                      <div className="flex items-center gap-2">
                        <HardDrive className="w-4 h-4" />
                        <span>{formatSize(download.sizeBytes)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(download.createdAt)}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => navigate(`/player/${download.id}`)}
                        className="flex-1 px-5 py-3 bg-linear-to-r from-(--primary) to-(--accent) text-white rounded-xl font-semibold hover:shadow-lg transition-all hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4" />
                        Play
                      </button>
                      <button
                        onClick={() => handleDelete(download.id, download.title)}
                        disabled={deletingId === download.id}
                        className="px-5 py-3 border-2 border-(--error) text-(--error) rounded-xl hover:bg-(--error) hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingId === download.id ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Trash2 className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  )
}
