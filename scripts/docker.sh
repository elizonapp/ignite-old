#!/bin/bash

# Docker Development Helper Script

set -e

COMMAND=${1:-help}

case $COMMAND in
  "dev")
    echo "🚀 Starting development environment..."
    docker-compose up --build
    ;;
  
  "dev:detached")
    echo "🚀 Starting development environment in background..."
    docker-compose up -d --build
    ;;
  
  "prod")
    echo "🚀 Starting production environment..."
    docker-compose -f docker-compose.prod.yml up --build
    ;;
  
  "prod:detached")
    echo "🚀 Starting production environment in background..."
    docker-compose -f docker-compose.prod.yml up -d --build
    ;;
  
  "stop")
    echo "🛑 Stopping all containers..."
    docker-compose down
    docker-compose -f docker-compose.prod.yml down
    ;;
  
  "clean")
    echo "🧹 Cleaning up containers and volumes..."
    docker-compose down -v
    docker-compose -f docker-compose.prod.yml down -v
    docker system prune -f
    ;;
  
  "logs")
    echo "📋 Showing logs..."
    docker-compose logs -f ${2:-app}
    ;;
  
  "shell")
    echo "🔧 Opening shell in app container..."
    docker-compose exec app sh
    ;;
  
  "db")
    echo "🗄️ Opening database shell..."
    docker-compose exec db psql -U elizon -d elizon_dev
    ;;
  
  "test")
    echo "🧪 Running tests in container..."
    docker-compose exec app npm test
    ;;
  
  "build")
    echo "🔨 Building Docker image..."
    docker build -t elizon:latest .
    ;;
  
  "help"|*)
    echo "🐳 Elizon Docker Development Helper"
    echo ""
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  dev              Start development environment"
    echo "  dev:detached     Start development environment in background"
    echo "  prod             Start production environment"
    echo "  prod:detached    Start production environment in background"
    echo "  stop             Stop all containers"
    echo "  clean            Clean up containers and volumes"
    echo "  logs [service]   Show logs for service (default: app)"
    echo "  shell            Open shell in app container"
    echo "  db               Open database shell"
    echo "  test             Run tests in container"
    echo "  build            Build Docker image"
    echo "  help             Show this help message"
    ;;
esac