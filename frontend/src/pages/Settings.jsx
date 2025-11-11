import { useState, useEffect } from 'react'
import { FolderOpen, Save, AlertCircle, CheckCircle2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { API_ENDPOINTS } from '../config/api'

export default function Settings() {
  const [downloadsPath, setDownloadsPath] = useState('')
  const [currentPath, setCurrentPath] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchCurrentPath()
  }, [])

  const fetchCurrentPath = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.settingsDownloadsPath)
      const data = await response.json()
      setCurrentPath(data.path)
      setDownloadsPath(data.path)
    } catch (error) {
      console.error('Error fetching downloads path:', error)
      setMessage({ type: 'error', text: 'Failed to load current settings' })
    }
  }

  const handleSave = async () => {
    if (!downloadsPath.trim()) {
      setMessage({ type: 'error', text: 'Please enter a valid path' })
      return
    }

    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const response = await fetch(API_ENDPOINTS.settingsDownloadsPath, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ path: downloadsPath }),
      })

      const data = await response.json()

      if (response.ok) {
        setCurrentPath(data.path)
        setMessage({ type: 'success', text: 'Downloads path updated successfully!' })
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to update path' })
      }
    } catch (error) {
      console.error('Error updating downloads path:', error)
      setMessage({ type: 'error', text: 'Failed to update downloads path' })
    } finally {
      setLoading(false)
    }
  }

  const handleBrowse = async () => {
    // Check if running in Electron
    if (window.electronAPI && window.electronAPI.openDirectoryDialog) {
      try {
        const selectedPath = await window.electronAPI.openDirectoryDialog();
        if (selectedPath) {
          setDownloadsPath(selectedPath);
          setMessage({ type: 'success', text: 'Path selected! Click "Save Changes" to apply.' });
        }
      } catch (error) {
        console.error('Error opening directory dialog:', error);
        setMessage({ type: 'error', text: 'Failed to open directory picker' });
      }
    } else {
      // For web version
      setMessage({ 
        type: 'error', 
        text: 'Please enter the full path manually (e.g., C:\\Users\\YourName\\Videos\\Downloads)' 
      });
    }
  }

  return (
    <div className="min-h-screen bg-(--background) py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-8"
        >
          <h1 className="text-3xl font-bold text-var mb-8">Settings</h1>

          <div className="space-y-6">
            {/* Downloads Path Section */}
            <div>
              <label htmlFor="downloads-path" className="block text-sm font-medium text-var mb-2">
                Downloads Directory
              </label>
              <p className="text-sm text-muted mb-4">
                Specify where downloaded videos should be saved on the server.
              </p>

              <div className="flex gap-2 mb-2">
                <input
                  id="downloads-path"
                  type="text"
                  value={downloadsPath}
                  onChange={(e) => setDownloadsPath(e.target.value)}
                  placeholder="e.g., C:\Users\YourName\Videos\Downloads"
                  className="flex-1 px-4 py-2 bg-surface border border-var rounded-lg text-var placeholder-muted focus:outline-none focus:ring-2 focus:ring-(--primary)"
                />
                <button
                  onClick={handleBrowse}
                  className="px-4 py-2 bg-surface border border-var rounded-lg text-var hover:bg-hover transition-colors flex items-center gap-2"
                  title="Browse for folder (manual entry required)"
                >
                  <FolderOpen className="w-5 h-5" />
                </button>
              </div>

              {currentPath && currentPath !== downloadsPath && (
                <p className="text-xs text-muted">
                  Current path: <code className="px-1 py-0.5 bg-surface rounded">{currentPath}</code>
                </p>
              )}

              <button
                onClick={handleSave}
                disabled={loading || downloadsPath === currentPath}
                className="mt-4 btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

            {/* Message Display */}
            {message.text && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`flex items-center gap-2 p-4 rounded-lg ${
                  message.type === 'error'
                    ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-800'
                    : 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-300 dark:border-green-800'
                }`}
              >
                {message.type === 'error' ? (
                  <AlertCircle className="w-5 h-5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                )}
                <p className="text-sm">{message.text}</p>
              </motion.div>
            )}

            {/* Info Section */}
            <div className="mt-8 p-4 bg-surface border border-var rounded-lg">
              <h3 className="text-sm font-semibold text-var mb-2">Important Notes:</h3>
              <ul className="text-sm text-muted space-y-1 list-disc list-inside">
                <li>The path must be accessible by the server</li>
                <li>The server needs write permissions for the specified directory</li>
                <li>Existing downloads will remain in their current location</li>
                <li>New downloads will use the updated path</li>
                <li>Use forward slashes (/) or double backslashes (\\) in Windows paths</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
