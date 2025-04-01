#!/bin/bash
# Simple installation script for VOIP bridge dependencies

echo "Installing required dependencies..."

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "npm is not installed. Please install Node.js and npm first."
    echo "Visit https://nodejs.org/ for installation instructions."
    exit 1
fi

# Install dependencies
npm install ws express cors

echo "Dependencies installed successfully!"
echo "Run the server with: node server.js"
echo ""
echo "Example: node server.js"