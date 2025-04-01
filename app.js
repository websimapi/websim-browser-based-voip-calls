import 'adapter';

class VoipApp {
    constructor() {
        this.localStream = null;
        this.peerConnection = null;
        this.speechSynthesis = window.speechSynthesis;
        this.speechRecognition = null;
        this.socket = null;
        this.isConnectedToServer = false;
        this.apiInfo = null;
        
        // Browser compatibility check for WebRTC and Speech APIs
        this.checkCompatibility();
        
        // Initialize UI elements
        this.initUI();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Try to connect to local bridge server
        this.connectToServer();
    }
    
    checkCompatibility() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.showError("Your browser doesn't support WebRTC. Please use a modern browser like Chrome, Firefox, or Edge.");
            return false;
        }
        
        if (!window.speechSynthesis) {
            this.showError("Your browser doesn't support the Web Speech API for text-to-speech. Please use a modern browser.");
            return false;
        }
        
        try {
            this.speechRecognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        } catch (e) {
            console.warn("Speech recognition not supported in this browser.");
        }
        
        return true;
    }
    
    initUI() {
        this.phoneNumberInput = document.getElementById('phoneNumber');
        this.callBtn = document.getElementById('callBtn');
        this.hangupBtn = document.getElementById('hangupBtn');
        this.callStatus = document.getElementById('callStatus');
        this.responseText = document.getElementById('responseText');
        this.speakBtn = document.getElementById('speakBtn');
        this.audioDisplay = document.getElementById('audioDisplay');
        this.inputLevel = document.getElementById('inputLevel');
        this.downloadBtn = document.getElementById('downloadBtn');
    }
    
    setupEventListeners() {
        this.callBtn.addEventListener('click', () => this.startCall());
        this.hangupBtn.addEventListener('click', () => this.endCall());
        this.speakBtn.addEventListener('click', () => this.speakResponse());
        this.downloadBtn.addEventListener('click', () => this.downloadScripts());
    }
    
    connectToServer() {
        const serverUrl = 'ws://localhost:3000';
        this.updateStatus("Connecting to VOIP bridge...");
        
        try {
            this.socket = new WebSocket(serverUrl);
            
            this.socket.onopen = () => {
                this.isConnectedToServer = true;
                this.updateStatus("Connected to VOIP bridge", "success");
                console.log("Connected to local VOIP bridge server");
                
                // Request API info from server
                this.socket.send(JSON.stringify({
                    type: 'getApiInfo'
                }));
            };
            
            this.socket.onmessage = (event) => {
                const data = JSON.parse(event.data);
                console.log("Received from server:", data);
                
                switch(data.type) {
                    case 'status':
                        this.updateStatus(data.message);
                        break;
                    case 'connected':
                        this.updateStatus(data.message, "success");
                        break;
                    case 'audio':
                        this.addToAudioDisplay(data.text, 'incoming');
                        break;
                    case 'apiInfo':
                        this.apiInfo = data.info;
                        console.log("VOIP API configured with provider:", this.apiInfo.provider);
                        break;
                }
            };
            
            this.socket.onclose = () => {
                this.isConnectedToServer = false;
                this.updateStatus("Disconnected from VOIP bridge", "error");
                console.log("Disconnected from server");
                
                // Try to reconnect after a short delay
                setTimeout(() => this.connectToServer(), 5000);
            };
            
            this.socket.onerror = (error) => {
                console.error("WebSocket error:", error);
                this.updateStatus("Error connecting to VOIP bridge. Make sure the bridge server is running.", "error");
            };
        } catch (error) {
            console.error("Failed to connect to server:", error);
            this.updateStatus("Failed to connect to VOIP bridge", "error");
        }
    }
    
    async startCall() {
        const phoneNumber = this.phoneNumberInput.value.trim();
        
        if (!phoneNumber) {
            this.updateStatus("Please enter a phone number", "error");
            return;
        }
        
        // Check if server has API configuration
        if (this.isConnectedToServer && !this.apiInfo) {
            this.updateStatus("Waiting for API configuration from server...", "warning");
            setTimeout(() => this.startCall(), 1000);
            return;
        }
        
        try {
            this.updateStatus("Requesting microphone access...");
            
            // Get user media for audio only
            this.localStream = await navigator.mediaDevices.getUserMedia({ 
                audio: true, 
                video: false 
            });
            
            // Set up audio level visualization
            this.setupAudioVisualization(this.localStream);
            
            // Update UI state
            this.callBtn.disabled = true;
            this.hangupBtn.disabled = false;
            this.speakBtn.disabled = false;
            
            if (this.isConnectedToServer && this.socket.readyState === WebSocket.OPEN) {
                // Send call request to server
                this.socket.send(JSON.stringify({
                    type: 'call',
                    phoneNumber: phoneNumber
                }));
                
                if (this.apiInfo) {
                    this.updateStatus(`Calling with ${this.apiInfo.provider} API...`);
                }
            } else {
                // Fallback to simulated call
                this.updateStatus("Using simulated call (server not connected)");
                this.simulateCall();
            }
            
        } catch (error) {
            this.showError("Error accessing microphone: " + error.message);
            console.error("Error starting call:", error);
        }
    }
    
    createPeerConnection() {
        // In a real implementation, this would set up a WebRTC peer connection
        // For demo purposes, this is a placeholder
        this.peerConnection = {
            // Simulated peer connection
            close: () => console.log("Peer connection closed")
        };
    }
    
    simulateCall() {
        // This is a placeholder for a real call implementation
        // In a real app, this would connect to a VOIP service API
        
        // Add a sample "incoming" message after a delay
        setTimeout(() => {
            this.addToAudioDisplay("Simulated incoming audio: Hello, how can I help you today?");
        }, 2000);
    }
    
    endCall() {
        // Stop media streams
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }
        
        // Close peer connection
        if (this.peerConnection) {
            this.peerConnection.close();
            this.peerConnection = null;
        }
        
        // Send hangup to server
        if (this.isConnectedToServer && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'hangup'
            }));
        }
        
        // Reset UI
        this.callBtn.disabled = false;
        this.hangupBtn.disabled = true;
        this.speakBtn.disabled = true;
        this.updateStatus("Call ended");
        
        // Reset input level
        this.inputLevel.style.width = "0%";
    }
    
    speakResponse() {
        const text = this.responseText.value.trim();
        
        if (!text) {
            return;
        }
        
        // Add the text to the display
        this.addToAudioDisplay(`You: ${text}`, 'outgoing');
        
        // Use speech synthesis to speak the text
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => {
            console.log("Text-to-speech finished");
        };
        
        this.speechSynthesis.speak(utterance);
        
        // Send to server
        if (this.isConnectedToServer && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'speak',
                text: text
            }));
        }
        
        // Clear input field
        this.responseText.value = '';
    }
    
    setupAudioVisualization(stream) {
        // Create an audio context
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        
        source.connect(analyser);
        
        // Get the volume data
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        const updateMeter = () => {
            if (!this.localStream) return;
            
            analyser.getByteFrequencyData(dataArray);
            
            // Calculate volume level (average of frequency data)
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
            }
            const average = sum / bufferLength;
            
            // Update the volume meter (scale to 0-100%)
            const levelPercentage = Math.min(100, Math.max(0, average * 100 / 256));
            this.inputLevel.style.width = `${levelPercentage}%`;
            
            // Request next frame
            requestAnimationFrame(updateMeter);
        };
        
        // Start the visualization
        updateMeter();
    }
    
    addToAudioDisplay(text, type = 'incoming') {
        // Remove placeholder if present
        const placeholder = this.audioDisplay.querySelector('.placeholder-text');
        if (placeholder) {
            this.audioDisplay.removeChild(placeholder);
        }
        
        const messageElem = document.createElement('div');
        messageElem.className = `message ${type}`;
        messageElem.textContent = text;
        
        this.audioDisplay.appendChild(messageElem);
        this.audioDisplay.scrollTop = this.audioDisplay.scrollHeight;
    }
    
    updateStatus(message, type = 'info') {
        this.callStatus.textContent = message;
        
        // Update status styling based on type
        this.callStatus.className = '';
        this.callStatus.classList.add(`status-${type}`);
    }
    
    showError(message) {
        this.updateStatus(message, 'error');
        alert(message);
    }
    
    downloadScripts() {
        // Create a zip file with all necessary scripts
        this.downloadFile('server.js');
        this.downloadFile('install.bat');
        this.downloadFile('install.sh');
    }
    
    downloadFile(filename) {
        fetch(filename)
            .then(response => response.blob())
            .then(blob => {
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            })
            .catch(error => {
                console.error(`Error downloading ${filename}:`, error);
                this.showError(`Failed to download ${filename}`);
            });
    }
}

// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new VoipApp();
});