# Browser-Based VOIP Application

This application provides browser-based VOIP functionality using WebRTC and a local WebSocket bridge.

## Setup Instructions

### Prerequisites
- Node.js and npm (Download from [nodejs.org](https://nodejs.org/))

### Installation

#### Windows
1. Double-click the `install.bat` file
2. Run the server: `node server.js`

#### Linux/Mac
1. Run the installation script: `bash install.sh`
2. Start the server: `node server.js`
   (Note: Use exactly this command, not 'nose' or other variants)

### Troubleshooting
If you encounter npm audit warnings, you can safely run:
```npm audit fix```

These warnings are related to dependencies used during development and don't affect the core functionality of the application.

### Manual Installation
If the scripts don't work, install dependencies manually:

