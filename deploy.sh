#!/bin/bash

# Deployment script for The French Punnection
# Run this on your server

set -e

echo "🎬 Deploying The French Punnection..."

# Variables
APP_NAME="french-punnection"
IMAGE_NAME="french-punnection:latest"
CONTAINER_NAME="french-punnection-app"
PORT=3000

# Stop and remove existing container if running
if docker ps -a | grep -q $CONTAINER_NAME; then
    echo "Stopping existing container..."
    docker stop $CONTAINER_NAME || true
    docker rm $CONTAINER_NAME || true
fi

# Build the Docker image
echo "Building Docker image..."
docker build -t $IMAGE_NAME .

# Run the container
echo "Starting container..."
docker run -d \
    --name $CONTAINER_NAME \
    --restart unless-stopped \
    -p 3000:3000 \
    -e TMDB_API_KEY=${TMDB_API_KEY} \
    -e PORT=3000 \
    $IMAGE_NAME

echo "✅ Deployment complete!"
echo "Container is running on port $PORT"
echo ""
echo "Check logs with: docker logs -f $CONTAINER_NAME"
echo "Stop with: docker stop $CONTAINER_NAME"
