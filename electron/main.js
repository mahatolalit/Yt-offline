const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

let mainWindow;
let backendProcess;
const isDev = process.env.NODE_ENV === 'development';
const BACKEND_PORT = 3000;

// Get the correct paths based on whether we're in dev or production
const getBackendPath = () => {
  if (isDev) {
    return path.join(__dirname, '..', 'backend', 'server.js');
  }
  // In production, the backend is in resources/app/backend
  return path.join(process.resourcesPath, 'app', 'backend', 'server.js');
};

const getFrontendPath = () => {
  if (isDev) {
    return 'http://localhost:5173'; // Vite dev server
  }
  // In production, the frontend is packaged with the app
  // electron/main.js is in resources/app/electron/
  // frontend/dist is in resources/app/frontend/dist/
  const frontendIndexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  console.log('Frontend index path:', frontendIndexPath);
  console.log('Frontend exists:', fs.existsSync(frontendIndexPath));
  return `file://${frontendIndexPath}`;
};

// Start the backend server
function startBackend() {
  return new Promise((resolve, reject) => {
    const backendPath = getBackendPath();
    
    console.log('Starting backend from:', backendPath);
    
    backendProcess = spawn('node', [backendPath], {
      env: {
        ...process.env,
        PORT: BACKEND_PORT.toString(),
      },
      stdio: isDev ? 'inherit' : 'ignore', // Hide terminal in production
      windowsHide: true, // Hide console window on Windows
    });

    backendProcess.on('error', (error) => {
      console.error('Failed to start backend:', error);
      reject(error);
    });

    // Wait a bit for backend to start
    setTimeout(() => {
      console.log('Backend started on port', BACKEND_PORT);
      resolve();
    }, 2000);
  });
}

// Create the main window
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    autoHideMenuBar: true, // Hide menu bar in production
    backgroundColor: '#1a1a1a',
  });

  // Remove menu in production
  if (!isDev) {
    mainWindow.setMenu(null);
  }

  const frontendPath = getFrontendPath();
  console.log('Loading frontend from:', frontendPath);
  mainWindow.loadURL(frontendPath);

  // Open DevTools to debug (you can comment this out later)
//   mainWindow.webContents.openDevTools();

  // Log any loading errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Frontend loaded successfully');
  });

  // Open DevTools in development
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Handle folder selection from renderer
ipcMain.handle('dialog:openDirectory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Select Downloads Directory',
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// App lifecycle
app.whenReady().then(async () => {
  try {
    // Start backend first
    await startBackend();
    
    // Then create window
    createWindow();
  } catch (error) {
    console.error('Failed to start application:', error);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  // Kill backend process
  if (backendProcess) {
    backendProcess.kill();
  }
  
  // Quit app
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('before-quit', () => {
  // Ensure backend is killed
  if (backendProcess) {
    backendProcess.kill('SIGTERM');
  }
});

// Handle any unhandled errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
});
