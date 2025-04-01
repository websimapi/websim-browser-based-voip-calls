@echo off
echo Installing required dependencies...

REM Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo npm is not installed. Please install Node.js and npm first.
    echo Visit https://nodejs.org/ for installation instructions.
    exit /b 1
)

REM Install dependencies
npm install ws express cors

echo Dependencies installed successfully!
echo Run the server with: node server.js