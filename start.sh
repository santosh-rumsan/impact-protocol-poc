#!/bin/bash

# Quick start script for Impact Protocol platform
echo "🚀 Starting Impact Protocol Platform..."
echo ""
echo "This will start all services in separate terminals."
echo "Make sure you have 'pnpm install' completed first."
echo ""

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm not found. Please install pnpm first:"
    echo "   npm install -g pnpm"
    exit 1
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    pnpm install
fi

echo "✅ Starting all services with pnpm dev:all"
echo ""
echo "Services will be available at:"
echo "  • Registry:      http://localhost:3000"
echo "  • SMS Service:   http://localhost:3001"
echo "  • IVR Service:   http://localhost:3002"
echo "  • Token Service: http://localhost:3003"
echo "  • Application 1: http://localhost:4001"
echo "  • Application 2: http://localhost:4002"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

pnpm dev:all
