import express from 'express';
import cors from 'cors';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Configuration
const CONFIG_FILE = path.join(__dirname, 'config.json');
let DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const YT_DLP_PATH = process.env.YT_DLP_PATH || 'yt-dlp';

// Load configuration
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      if (config.downloadsPath) {
        DOWNLOADS_DIR = config.downloadsPath;
      }
    } else if (process.env.DOWNLOADS_PATH) {
      // Use environment variable if no config file exists
      DOWNLOADS_DIR = process.env.DOWNLOADS_PATH;
    }
  } catch (error) {
    console.error('Error loading config:', error);
  }
}

// Save configuration
function saveConfig(config) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
  } catch (error) {
    console.error('Error saving config:', error);
    throw error;
  }
}

// Load config on startup
loadConfig();

// Ensure downloads directory exists
if (!fs.existsSync(DOWNLOADS_DIR)) {
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
}

// In-memory state
let activeDownload = null;
const sseClients = [];

// Helper: Validate YouTube URL
function isValidYouTubeUrl(url) {
  const patterns = [
    /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/,
    /^(https?:\/\/)?(www\.)?youtube\.com\/watch\?v=[\w-]+/,
    /^(https?:\/\/)?(www\.)?youtu\.be\/[\w-]+/
  ];
  return patterns.some(pattern => pattern.test(url));
}

// Helper: Sanitize filename
function sanitizeFilename(filename) {
  return filename.replace(/[^a-z0-9_\-\.]/gi, '_').substring(0, 200);
}

// Helper: Send SSE to all clients
function broadcastSSE(data) {
  const message = `data: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(client => {
    try {
      client.write(message);
    } catch (error) {
      console.error('Error sending SSE:', error);
    }
  });
}

// Helper: Get metadata JSON path
function getMetadataPath(videoId) {
  return path.join(DOWNLOADS_DIR, `${videoId}.json`);
}

// API Routes

// POST /api/download - Start a new download
app.post('/api/download', async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  if (!isValidYouTubeUrl(url)) {
    return res.status(400).json({ error: 'Invalid YouTube URL' });
  }

  if (activeDownload) {
    return res.status(409).json({ error: 'Another download in progress' });
  }

  const downloadId = uuidv4();
  const outputTemplate = path.join(DOWNLOADS_DIR, `${downloadId}.%(ext)s`);

  activeDownload = {
    id: downloadId,
    url,
    status: 'queued',
    progress: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speed: 0,
    eta: 0
  };

  res.status(202).json({ downloadId, status: 'queued' });

  // Start yt-dlp process
  const ytDlpArgs = [
    '--newline',
    '--progress',
    '--write-info-json',        // Write full metadata to JSON file
    '--print', 'after_move:filepath',
    '--print', 'after_move:%(title)s',
    '--print', 'after_move:%(duration)s',
    // More flexible format selection to handle signature issues
    '--format', 'bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/best[ext=mp4][height<=1080]/bestvideo+bestaudio/best',
    '--merge-output-format', 'mp4',
    '--output', outputTemplate,
    '--no-playlist',
    '--no-check-certificates',  // Skip certificate validation if needed
    '--prefer-free-formats',    // Prefer non-DRM formats
    '--extractor-retries', '3', // Retry on extraction failures
    '--fragment-retries', '3',  // Retry on fragment download failures
    url
  ];

  const ytDlp = spawn(YT_DLP_PATH, ytDlpArgs);

  activeDownload.status = 'running';
  activeDownload.process = ytDlp;

  let metadata = {
    id: downloadId,
    url,
    title: '',
    description: '',
    duration: 0,
    filename: '',
    createdAt: new Date().toISOString()
  };

  let outputLines = [];
  let stderrLines = [];

  ytDlp.stdout.on('data', (data) => {
    const lines = data.toString().split('\n');
    
    lines.forEach(line => {
      line = line.trim();
      if (!line) return;

      outputLines.push(line);

      // Parse progress: [download]  50.0% of 10.00MiB at 1.00MiB/s ETA 00:05
      const progressMatch = line.match(/\[download\]\s+(\d+\.?\d*)%.*?of\s+(\S+).*?at\s+(\S+).*?ETA\s+(\S+)/);
      if (progressMatch) {
        activeDownload.progress = parseFloat(progressMatch[1]);
        activeDownload.speed = progressMatch[3];
        activeDownload.eta = progressMatch[4];

        broadcastSSE({
          type: 'progress',
          downloadId,
          progressPercent: activeDownload.progress,
          speed: activeDownload.speed,
          eta: activeDownload.eta
        });
      }
    });
  });

  ytDlp.stderr.on('data', (data) => {
    const stderr = data.toString();
    stderrLines.push(stderr);
    
    // Only log non-WARNING messages to reduce noise
    if (!stderr.includes('WARNING')) {
      console.error('yt-dlp stderr:', stderr);
    }
  });

  ytDlp.on('close', (code) => {
    if (code === 0) {
      // Extract metadata from output
      const relevantLines = outputLines.filter(l => !l.startsWith('['));
      
      if (relevantLines.length >= 3) {
        metadata.filename = path.basename(relevantLines[0]);
        metadata.title = relevantLines[1] || 'Unknown Title';
        metadata.duration = parseInt(relevantLines[2]) || 0;
      }

      // Find the actual downloaded file
      const files = fs.readdirSync(DOWNLOADS_DIR).filter(f => f.startsWith(downloadId));
      if (files.length > 0) {
        const videoFile = files.find(f => f.endsWith('.mp4') || f.endsWith('.webm') || f.endsWith('.mkv'));
        if (videoFile) {
          metadata.filename = videoFile;
          const stats = fs.statSync(path.join(DOWNLOADS_DIR, videoFile));
          metadata.sizeBytes = stats.size;
        }

        // Read the full description from the info.json file
        const infoJsonFile = files.find(f => f.endsWith('.info.json'));
        if (infoJsonFile) {
          try {
            const infoJsonPath = path.join(DOWNLOADS_DIR, infoJsonFile);
            const infoData = JSON.parse(fs.readFileSync(infoJsonPath, 'utf8'));
            
            // Get the full description from the JSON metadata
            metadata.description = infoData.description || '';
            
            // Optionally delete the info.json file after reading
            fs.unlinkSync(infoJsonPath);
          } catch (error) {
            console.error('Error reading info.json:', error);
            metadata.description = '';
          }
        }
      }

      // Save metadata
      fs.writeFileSync(getMetadataPath(downloadId), JSON.stringify(metadata, null, 2));

      activeDownload.status = 'completed';
      broadcastSSE({
        type: 'completed',
        downloadId,
        metadata
      });
    } else {
      // Parse error from stderr
      let errorMessage = 'Download failed';
      const errorLine = stderrLines.find(line => 
        line.includes('ERROR') && !line.includes('WARNING')
      );
      
      if (errorLine) {
        if (errorLine.includes('Video unavailable')) {
          errorMessage = 'Video is unavailable or private';
        } else if (errorLine.includes('HTTP Error')) {
          errorMessage = 'Network error - please check your connection';
        } else if (errorLine.includes('not a valid URL')) {
          errorMessage = 'Invalid video URL';
        } else {
          errorMessage = 'Download failed - video may be restricted or unavailable';
        }
      } else if (stderrLines.some(line => line.includes('nsig extraction failed'))) {
        errorMessage = 'Download failed - please update yt-dlp to the latest version';
      }
      
      console.error(`Download ${downloadId} failed with code ${code}`);
      console.error('Last stderr lines:', stderrLines.slice(-5).join('\n'));
      
      activeDownload.status = 'error';
      broadcastSSE({
        type: 'error',
        downloadId,
        message: errorMessage
      });
    }

    activeDownload = null;
  });

  ytDlp.on('error', (error) => {
    console.error('yt-dlp error:', error);
    activeDownload.status = 'error';
    broadcastSSE({
      type: 'error',
      downloadId,
      message: error.message
    });
    activeDownload = null;
  });
});

// GET /api/downloads - List all downloads
app.get('/api/downloads', (req, res) => {
  try {
    const files = fs.readdirSync(DOWNLOADS_DIR);
    const metadataFiles = files.filter(f => f.endsWith('.json'));
    
    const downloads = metadataFiles.map(file => {
      const content = fs.readFileSync(path.join(DOWNLOADS_DIR, file), 'utf8');
      return JSON.parse(content);
    }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(downloads);
  } catch (error) {
    console.error('Error listing downloads:', error);
    res.status(500).json({ error: 'Failed to list downloads' });
  }
});

// GET /api/download/status/:downloadId - Get download status
app.get('/api/download/status/:downloadId', (req, res) => {
  const { downloadId } = req.params;

  if (activeDownload && activeDownload.id === downloadId) {
    res.json({
      downloadId: activeDownload.id,
      status: activeDownload.status,
      progressPercent: activeDownload.progress,
      speed: activeDownload.speed,
      eta: activeDownload.eta
    });
  } else {
    // Check if completed
    const metadataPath = getMetadataPath(downloadId);
    if (fs.existsSync(metadataPath)) {
      res.json({
        downloadId,
        status: 'completed',
        progressPercent: 100
      });
    } else {
      res.status(404).json({ error: 'Download not found' });
    }
  }
});

// POST /api/download/cancel/:downloadId - Cancel download
app.post('/api/download/cancel/:downloadId', (req, res) => {
  const { downloadId } = req.params;

  if (activeDownload && activeDownload.id === downloadId) {
    if (activeDownload.process) {
      activeDownload.process.kill();
    }
    
    broadcastSSE({
      type: 'cancelled',
      downloadId
    });

    activeDownload = null;
    res.json({ message: 'Download cancelled' });
  } else {
    res.status(404).json({ error: 'Active download not found' });
  }
});

// GET /api/download/events - SSE endpoint
app.get('/api/download/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  sseClients.push(res);

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

  req.on('close', () => {
    const index = sseClients.indexOf(res);
    if (index !== -1) {
      sseClients.splice(index, 1);
    }
  });
});

// GET /api/download/stream/:filename - Stream video file
app.get('/api/download/stream/:filename', (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(DOWNLOADS_DIR, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(filePath, { start, end });

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4',
    });

    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    });

    fs.createReadStream(filePath).pipe(res);
  }
});

// DELETE /api/download/:id - Delete a download
app.delete('/api/download/:id', (req, res) => {
  const { id } = req.params;
  
  try {
    const metadataPath = getMetadataPath(id);
    if (fs.existsSync(metadataPath)) {
      const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
      
      // Delete video file
      const videoPath = path.join(DOWNLOADS_DIR, metadata.filename);
      if (fs.existsSync(videoPath)) {
        fs.unlinkSync(videoPath);
      }
      
      // Delete metadata file
      fs.unlinkSync(metadataPath);
      
      res.json({ message: 'Download deleted successfully' });
    } else {
      res.status(404).json({ error: 'Download not found' });
    }
  } catch (error) {
    console.error('Error deleting download:', error);
    res.status(500).json({ error: 'Failed to delete download' });
  }
});

// GET /api/settings/downloads-path - Get current downloads path
app.get('/api/settings/downloads-path', (req, res) => {
  res.json({ path: DOWNLOADS_DIR });
});

// POST /api/settings/downloads-path - Update downloads path
app.post('/api/settings/downloads-path', (req, res) => {
  const { path: newPath } = req.body;

  if (!newPath || typeof newPath !== 'string') {
    return res.status(400).json({ error: 'Valid path is required' });
  }

  try {
    // Resolve and normalize the path
    const resolvedPath = path.resolve(newPath);
    
    // Security: Prevent setting to system directories
    const dangerousPaths = [
      'C:\\Windows',
      'C:\\Program Files',
      'C:\\Program Files (x86)',
      process.env.SystemRoot,
      process.env.ProgramFiles,
      process.env.windir
    ].filter(Boolean).map(p => p.toLowerCase());
    
    if (dangerousPaths.some(dangerous => resolvedPath.toLowerCase().startsWith(dangerous))) {
      return res.status(400).json({ 
        error: 'Cannot set downloads path to system directories' 
      });
    }

    // Check if directory exists, if not try to create it
    if (!fs.existsSync(resolvedPath)) {
      try {
        fs.mkdirSync(resolvedPath, { recursive: true });
      } catch (error) {
        return res.status(400).json({ 
          error: `Cannot create directory: ${error.message}` 
        });
      }
    }

    // Check if it's a directory
    const stats = fs.statSync(resolvedPath);
    if (!stats.isDirectory()) {
      return res.status(400).json({ error: 'Path must be a directory' });
    }

    // Test write permissions by trying to create a temp file
    const testFile = path.join(resolvedPath, '.write_test_' + Date.now());
    try {
      fs.writeFileSync(testFile, 'test');
      fs.unlinkSync(testFile);
    } catch (error) {
      return res.status(400).json({ 
        error: 'No write permission for this directory' 
      });
    }

    // Update the downloads directory
    DOWNLOADS_DIR = resolvedPath;

    // Save to config file
    saveConfig({ downloadsPath: resolvedPath });

    res.json({ 
      path: DOWNLOADS_DIR,
      message: 'Downloads path updated successfully' 
    });
  } catch (error) {
    console.error('Error updating downloads path:', error);
    res.status(500).json({ 
      error: `Failed to update path: ${error.message}` 
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', activeDownload: activeDownload ? activeDownload.id : null });
});

app.listen(PORT, () => {
  console.log(`✓ Backend server running on http://localhost:${PORT}`);
  console.log(`✓ Downloads directory: ${DOWNLOADS_DIR}`);
  console.log(`✓ Using yt-dlp: ${YT_DLP_PATH}`);
});
