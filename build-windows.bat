@echo off
:: Change to the directory where this batch file is located
cd /d "%~dp0"

echo ========================================
echo   Building YT Offline Windows App
echo ========================================
echo.
echo Current directory: %CD%
echo.
echo NOTE: This script requires Administrator privileges
echo to create symbolic links during build.
echo.
echo If build fails with "Cannot create symbolic link" error:
echo   1. Right-click this file
echo   2. Select "Run as administrator"
echo   3. Run again
echo.
pause
echo.

echo [1/2] Building frontend...
cd frontend
call npm run build
if %errorlevel% neq 0 (
    echo ERROR: Frontend build failed
    pause
    exit /b 1
)
cd ..
echo.

echo [2/2] Building Electron app...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npx electron-builder --win
if %errorlevel% neq 0 (
    echo ERROR: Electron build failed
    echo.
    echo TRY: Run this script as Administrator
    echo Right-click build-windows.bat and select "Run as administrator"
    pause
    exit /b 1
)
echo.

echo ========================================
echo   Build Complete!
echo ========================================
echo.
echo Your Windows app is ready in:
echo   dist-electron\YT Offline Setup 1.0.0.exe (Installer)
echo   dist-electron\YT-Offline-Portable.exe (Portable)
echo.
pause
