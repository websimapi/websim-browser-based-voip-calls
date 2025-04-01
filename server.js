const WebSocket = require('ws');
const express = require('express');
const http = require('http');
const cors = require('cors');
const { exec } = require('child_process');
const os = require('os');

// Check for required packages
try {
  require('ws');
  require('express');
  require('cors');
} catch (e) {
  console.error('Missing dependencies. Please run: npm install ws express cors');
  process.exit(1);
}

const app = express();
app.use(cors());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Track active calls
const activeConnections = new Map();

wss.on('connection', (ws) => {
  console.log('Client connected');
  const clientId = Date.now().toString();
  activeConnections.set(clientId, ws);

  ws.on('message', (message) => {
    const data = JSON.parse(message);
    console.log('Received:', data);
    
    switch(data.type) {
      case 'call':
        handleCall(data.phoneNumber, ws);
        break;
      case 'hangup':
        handleHangup(clientId, ws);
        break;
      case 'speak':
        handleSpeak(data.text, ws);
        break;
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    handleHangup(clientId, ws);
    activeConnections.delete(clientId);
  });

  // Send initial connection success
  ws.send(JSON.stringify({ type: 'status', message: 'Connected to VOIP bridge' }));
});

function handleCall(phoneNumber, ws) {
  // In a real implementation, this would connect to a VOIP service
  // For now, we'll simulate the call
  ws.send(JSON.stringify({
    type: 'status',
    message: `Calling ${phoneNumber}...`
  }));
  
  // Simulate connection delay
  setTimeout(() => {
    ws.send(JSON.stringify({
      type: 'connected',
      message: `Call connected to ${phoneNumber}`
    }));
    
    // Simulate incoming audio after delay
    setTimeout(() => {
      ws.send(JSON.stringify({
        type: 'audio',
        text: 'Hello, how can I help you today?'
      }));
    }, 2000);
  }, 1500);
}

function handleHangup(clientId, ws) {
  // In a real implementation, this would disconnect from the VOIP service
  ws.send(JSON.stringify({
    type: 'status',
    message: 'Call ended'
  }));
}

function handleSpeak(text, ws) {
  // In a real implementation, this would send audio to the VOIP service
  console.log('Speaking:', text);
  
  // Simulate response to user's input
  setTimeout(() => {
    ws.send(JSON.stringify({
      type: 'audio',
      text: `I heard you say: ${text}. How can I assist further?`
    }));
  }, 1000);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`VOIP Bridge Server running on port ${PORT}`);
  
  // Open browser automatically
  const platform = os.platform();
  const url = `http://localhost:${PORT}`;
  
  if (platform === 'win32') {
    exec(`start "" "${url}"`);
  } else if (platform === 'darwin') {
    exec(`open "${url}"`);
  } else if (platform === 'linux') {
    exec(`xdg-open "${url}"`);
  }
  
  console.log('Install instructions:');
  console.log('1. npm install ws express cors');
  console.log('2. node server.js');
  console.log('3. Open your browser to the WebRTC app and connect');
});

// Serve static files
app.use(express.static('.'));