# 📺 YT Offline - YouTube Video Downloader & Player

A full-stack application for downloading YouTube videos and playing them offline. Available as both a **web application** and **Windows desktop app**. Built with Node.js, Express, React, Vite, TailwindCSS, and Electron.

## 🎯 Available Versions

- **🌐 Web App** - Run in your browser (original version)
- **🖥️ Windows Desktop App** - Native Windows application with Electron (NEW!)

## ✨ Features

- 🎬 Download YouTube videos for offline viewing
- 📊 Real-time download progress with Server-Sent Events (SSE)
- 🎥 Built-in HTML5 video player with seeking support
- 📱 Responsive design for mobile and desktop
- 🖥️ **Native Windows desktop application**
- 📂 **Native folder picker in Windows app**
- ⚙️ Configurable downloads directory
- 🔒 Single active download constraint (no concurrent downloads)
- 💾 Local filesystem storage
- 🎯 No authentication or database required
- 🌐 Cross-platform support (Windows & Linux)

## 🏗️ Architecture

**Frontend:**
- Vite 5.x + React 18
- TailwindCSS 4.x
- React Router for SPA routing
- Server-Sent Events for real-time updates

**Backend:**
- Node.js + Express
- yt-dlp for video downloading
- In-memory download queue
- Static file serving with Range request support

## 📋 Prerequisites

Before running this application, you need to install:

### 1. Node.js
- Download and install [Node.js](https://nodejs.org/) (v18 or higher)
- Verify installation: `node --version`

### 2. yt-dlp

**Windows:**
```powershell
# Using winget
winget install yt-dlp

# Or using Chocolatey
choco install yt-dlp

# Or manually download from https://github.com/yt-dlp/yt-dlp/releases
# Place yt-dlp.exe in your PATH
```

**Linux:**
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install yt-dlp

# Or using pip
pip install yt-dlp

# Or download binary
sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
sudo chmod a+rx /usr/local/bin/yt-dlp
```

**Verify yt-dlp installation:**
```bash
yt-dlp --version
```

## 🚀 Installation & Setup

### 🖥️ Windows Desktop App (Recommended for Windows Users)

For the full desktop experience with native features:

**Option 1: Quick Setup (Recommended)**
```powershell
# Run the setup script
.\setup-electron.bat
```

**Option 2: Manual Setup**
```powershell
# Install all dependencies
npm install
npm run install:all
```

**Run in Development Mode:**
```powershell
npm run dev
```

**Build Windows Installer:**
```powershell
# Quick build
.\build-windows.bat

# Or manually
npm run build:win
```

📖 **Detailed Guide:** See [ELECTRON_BUILD_GUIDE.md](ELECTRON_BUILD_GUIDE.md) for complete instructions.

---

### 🌐 Web Application (Browser Version)

### 1. Clone or navigate to the project directory
```bash
cd c:\Users\Lalit\Desktop\Yt-offline
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ..\frontend
npm install
```

## 🎯 Running the Application

### Start Backend Server
```bash
cd backend
npm start
# Or for development with auto-reload:
npm run dev
```

Backend will run on: `http://localhost:3000`

### Start Frontend Development Server
```bash
cd frontend
npm run dev
```

Frontend will run on: `http://localhost:5173`

### Open in Browser
Navigate to: `http://localhost:5173`

## 📁 Project Structure

```
Yt-offline/
├── backend/
│   ├── server.js           # Express server with all API routes
│   ├── package.json        # Backend dependencies
│   └── downloads/          # Downloaded videos storage (auto-created)
│
├── frontend/
│   ├── src/
│   │   ├── main.jsx        # React app entry point
│   │   ├── App.jsx         # Main app component with routing
│   │   ├── index.css       # Global styles with Tailwind
│   │   ├── pages/
│   │   │   ├── Landing.jsx     # Home page with URL input
│   │   │   ├── Downloads.jsx   # Downloaded videos list
│   │   │   ├── Player.jsx      # Video player page
│   │   │   └── Settings.jsx    # Settings page for downloads path
│   │   └── components/
│   │       └── ProgressModal.jsx   # Download progress modal
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── .gitignore
├── Prompt.txt              # Original specification
└── README.md               # This file
```

## 🔌 API Endpoints

### POST `/api/download`
Start a new download
- **Body:** `{ "url": "youtube-url" }`
- **Response:** `{ "downloadId": "uuid", "status": "queued" }`
- **Status Codes:**
  - 202 Accepted - Download started
  - 409 Conflict - Another download in progress
  - 400 Bad Request - Invalid URL

### GET `/api/downloads`
List all downloaded videos
- **Response:** Array of video metadata objects

### GET `/api/download/status/:downloadId`
Get download status
- **Response:** `{ "downloadId", "status", "progressPercent", "speed", "eta" }`

### GET `/api/download/events`
Server-Sent Events stream for real-time progress
- **Events:** `progress`, `completed`, `error`, `cancelled`

### GET `/api/download/stream/:filename`
Stream video file (with Range request support)
- **Headers:** Supports `Range` header for seeking

### POST `/api/download/cancel/:downloadId`
Cancel an active download

### DELETE `/api/download/:id`
Delete a downloaded video

### GET `/api/settings/downloads-path`
Get current downloads directory path
- **Response:** `{ "path": "/absolute/path/to/downloads" }`

### POST `/api/settings/downloads-path`
Update downloads directory path
- **Body:** `{ "path": "/new/path/to/downloads" }`
- **Response:** `{ "path": "/new/path/to/downloads", "message": "..." }`
- **Validation:** Creates directory if not exists, checks write permissions

### GET `/health`
Health check endpoint

## 🎮 Usage

1. **Download a Video:**
   - Open the app in your browser
   - Paste a YouTube URL in the input field
   - Click the arrow button (→)
   - Watch real-time download progress
   - Automatically redirected to Downloads page on completion

2. **View Downloads:**
   - Click "View Downloads" on the home page
   - See all downloaded videos with metadata
   - Click "Play" to watch a video
   - Click "Delete" to remove a video

3. **Play Videos:**
   - Videos play in the built-in HTML5 player
   - Full seeking support
   - View title and description

4. **Configure Settings:**
   - Click the Settings icon (⚙️) in the navigation bar
   - Enter a custom downloads directory path
   - The app will validate and create the directory if needed
   - New downloads will be saved to the updated location

## ⚙️ Configuration

### Custom Downloads Directory
You can change where videos are saved in two ways:

**1. Via Web Interface (Recommended):**
- Go to Settings page (click ⚙️ icon in navbar)
- Enter your desired path (e.g., `D:\Videos\YouTube`)
- Click "Save Changes"
- The directory will be created if it doesn't exist
- Settings are saved in `backend/config.json`

**2. Via Environment Variable:**
Set before starting the backend:
```powershell
# Windows
$env:DOWNLOADS_PATH="D:\Videos\YouTube"

# Linux
export DOWNLOADS_PATH="/home/user/Videos/YouTube"
```

### Custom yt-dlp Path
If yt-dlp is not in your PATH, set the environment variable:

**Windows:**
```powershell
$env:YT_DLP_PATH="C:\path\to\yt-dlp.exe"
```

**Linux:**
```bash
export YT_DLP_PATH="/path/to/yt-dlp"
```

### Custom Port
Change backend port:
```bash
# Windows
$env:PORT=3000

# Linux
export PORT=3000
```

## 🛡️ Security Features

- ✅ URL validation (YouTube only)
- ✅ Filename sanitization (prevents path traversal)
- ✅ CORS enabled for frontend
- ✅ No shell execution (direct binary spawning)
- ✅ User-friendly error messages (no server internals exposed)

## 🐛 Troubleshooting

### "yt-dlp not found"
- Ensure yt-dlp is installed and in your PATH
- Or set `YT_DLP_PATH` environment variable

### "nsig extraction failed" or "Download failed"
**This is the most common issue and means your yt-dlp version is outdated.**

**Quick Fix (Windows):**
```powershell
.\update-ytdlp.bat
```

**Quick Fix (Linux):**
```bash
chmod +x update-ytdlp.sh
./update-ytdlp.sh
```

**Manual Update:**
```powershell
# Self-update (if installed via pip or binary)
yt-dlp -U

# Or reinstall via winget (Windows)
winget upgrade yt-dlp

# Or via pip
pip install --upgrade yt-dlp
```

After updating, restart your backend server.

### "Cannot connect to backend"
- Verify backend is running on port 3000
- Check firewall settings

### "Download failed"
- Check if the YouTube URL is valid
- Ensure you have write permissions to `/backend/downloads/`
- Verify internet connection
- Update yt-dlp to the latest version (see above)

### "Video won't play"
- Ensure the video file exists in `/backend/downloads/`
- Check browser console for errors
- Try a different browser

## 📝 Development Notes

### Building for Production

**Frontend:**
```bash
cd frontend
npm run build
```

The `dist/` folder can be served statically or integrated with the backend.

**Backend:**
Already production-ready. Just run:
```bash
node server.js
```

### Cross-Platform Notes

- All file paths use `path.join()` for compatibility
- Process spawning uses array arguments (not shell strings)
- Downloads directory created automatically with proper permissions

## 🚧 Limitations (MVP)

- ❌ No user authentication
- ❌ No database
- ❌ Only one download at a time
- ❌ No playlists support
- ❌ No video transcoding
- ❌ No comments or recommendations
- ❌ No download queue (only single active)

## 📜 License

MIT

## 🙏 Credits

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - YouTube video downloader
- [Express](https://expressjs.com/) - Backend framework
- [Vite](https://vitejs.dev/) - Frontend build tool
- [React](https://react.dev/) - UI library
- [TailwindCSS](https://tailwindcss.com/) - Styling

## 📞 Support

For issues or questions:
1. Check the Troubleshooting section
2. Verify all prerequisites are installed
3. Check console logs (both browser and backend)

---

**Happy downloading! 🎉**
