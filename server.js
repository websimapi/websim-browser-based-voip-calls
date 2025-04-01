const WebSocket = require('ws');
const express = require('express');
const http = require('http');
const cors = require('cors');
const { exec } = require('child_process');
const os = require('os');
const readline = require('readline');
const fs = require('fs');

// Configuration file for API keys
const CONFIG_FILE = './voip_config.json';
let voipConfig = {
  apiProvider: '',
  apiKey: '',
  apiSecret: ''
};

// Load or create configuration
function loadOrCreateConfig() {
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      voipConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      console.log('VOIP configuration loaded successfully');
      return true;
    } catch (error) {
      console.error('Error reading configuration file:', error);
    }
  }
  return false;
}

// Prompt for API configuration
async function promptForConfig() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  console.log('\n===== VOIP API Configuration =====');
  console.log('This setup will help configure your VOIP service provider credentials.');
  console.log('Supported providers: Twilio, Vonage (Nexmo), Plivo\n');
  
  return new Promise((resolve) => {
    rl.question('Enter VOIP provider name (Twilio, Vonage, Plivo): ', (provider) => {
      voipConfig.apiProvider = provider.trim();
      
      rl.question(`Enter your ${provider} API Key/SID: `, (apiKey) => {
        voipConfig.apiKey = apiKey.trim();
        
        rl.question(`Enter your ${provider} API Secret/Auth Token: `, (apiSecret) => {
          voipConfig.apiSecret = apiSecret.trim();
          
          // Save configuration to file
          fs.writeFileSync(CONFIG_FILE, JSON.stringify(voipConfig, null, 2));
          console.log('\nConfiguration saved successfully!');
          
          rl.close();
          resolve(true);
        });
      });
    });
  });
}

// Initialize configuration
async function initializeConfig() {
  if (!loadOrCreateConfig()) {
    await promptForConfig();
  }
}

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
      case 'getApiInfo':
        ws.send(JSON.stringify({
          type: 'apiInfo',
          info: {
            provider: voipConfig.apiProvider,
            configured: !!voipConfig.apiKey
          }
        }));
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
  // using the configured API credentials
  console.log(`Using ${voipConfig.apiProvider} API to place call to ${phoneNumber}`);
  
  // Example of how the credentials would be used with a real provider
  if (voipConfig.apiProvider === 'Twilio') {
    console.log(`Using Twilio SID: ${voipConfig.apiKey.substring(0, 4)}...`);
    // In a real implementation: const client = require('twilio')(voipConfig.apiKey, voipConfig.apiSecret);
  } else if (voipConfig.apiProvider === 'Vonage') {
    console.log(`Using Vonage API Key: ${voipConfig.apiKey.substring(0, 4)}...`);
    // In a real implementation: const vonage = new Vonage({ apiKey: voipConfig.apiKey, apiSecret: voipConfig.apiSecret });
  } else if (voipConfig.apiProvider === 'Plivo') {
    console.log(`Using Plivo Auth ID: ${voipConfig.apiKey.substring(0, 4)}...`);
    // In a real implementation: const plivo = new plivo.Client(voipConfig.apiKey, voipConfig.apiSecret);
  }
  
  // For now, we'll simulate the call
  ws.send(JSON.stringify({
    type: 'status',
    message: `Calling ${phoneNumber} using ${voipConfig.apiProvider}...`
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

// Initialize configuration before starting the server
initializeConfig().then(() => {
  server.listen(PORT, () => {
    console.log(`VOIP Bridge Server running on port ${PORT}`);
    console.log(`Using VOIP provider: ${voipConfig.apiProvider}`);
    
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
});

// Serve static files
app.use(express.static('.'));