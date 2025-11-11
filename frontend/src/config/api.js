// API configuration for both web and Electron
const isElectron = window.electronAPI?.isElectron || false;

export const API_BASE_URL = isElectron 
  ? 'http://localhost:3000' 
  : '';

export const API_ENDPOINTS = {
  download: `${API_BASE_URL}/api/download`,
  downloads: `${API_BASE_URL}/api/downloads`,
  downloadStatus: (id) => `${API_BASE_URL}/api/download/status/${id}`,
  downloadCancel: (id) => `${API_BASE_URL}/api/download/cancel/${id}`,
  downloadStream: (filename) => `${API_BASE_URL}/api/download/stream/${filename}`,
  downloadDelete: (id) => `${API_BASE_URL}/api/download/${id}`,
  downloadEvents: `${API_BASE_URL}/api/download/events`,
  settingsDownloadsPath: `${API_BASE_URL}/api/settings/downloads-path`,
};
