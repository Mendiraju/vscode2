#!/bin/bash

# Heroku Deployment Script
# Run this script to deploy to Heroku

set -e

echo "🚀 Starting Heroku deployment for AI Prompt Gallery..."

# Check if Heroku CLI is installed
if ! command -v heroku &> /dev/null; then
    echo "❌ Heroku CLI is not installed. Please install it from https://devcenter.heroku.com/articles/heroku-cli"
    exit 1
fi

# Check if logged in to Heroku
if ! heroku auth:whoami &> /dev/null; then
    echo "❌ Not logged in to Heroku. Please run 'heroku login' first."
    exit 1
fi

# Get app name from user or use default
read -p "Enter your Heroku app name (or press Enter for 'ai-prompt-gallery-'): " APP_NAME
if [ -z "$APP_NAME" ]; then
    APP_NAME="ai-prompt-gallery-$(date +%s)"
fi

echo "📱 Creating Heroku app: $APP_NAME"

# Create Heroku app
heroku create $APP_NAME

# Add PostgreSQL addon
echo "🗄️ Adding PostgreSQL database..."
heroku addons:create heroku-postgresql:mini -a $APP_NAME

# Set environment variables
echo "🔧 Setting environment variables..."

# Get admin credentials
read -p "Enter admin username (default: admin): " ADMIN_USER
ADMIN_USER=${ADMIN_USER:-admin}

read -s -p "Enter admin password (default: admin123): " ADMIN_PASS
ADMIN_PASS=${ADMIN_PASS:-admin123}
echo

# Generate JWT secret
JWT_SECRET=$(openssl rand -base64 32)

# Set environment variables
heroku config:set ADMIN_USER="$ADMIN_USER" -a $APP_NAME
heroku config:set ADMIN_PASS="$ADMIN_PASS" -a $APP_NAME
heroku config:set JWT_SECRET="$JWT_SECRET" -a $APP_NAME
heroku config:set NODE_ENV=production -a $APP_NAME

echo "✅ Environment variables set successfully!"

# Deploy to Heroku
echo "🚀 Deploying to Heroku..."
git add .
git commit -m "Deploy AI Prompt Gallery to Heroku" || echo "No changes to commit"

# Add Heroku remote if it doesn't exist
if ! git remote | grep heroku &> /dev/null; then
    heroku git:remote -a $APP_NAME
fi

git push heroku main

# Run database migrations and seeding
echo "🗄️ Setting up database..."
heroku run npm run migrate -a $APP_NAME
heroku run npm run seed -a $APP_NAME

# Open the app
echo "🎉 Deployment complete!"
echo "🌐 Your app is available at: https://$APP_NAME.herokuapp.com"
echo "🔐 Admin panel: https://$APP_NAME.herokuapp.com/admin"
echo "👤 Admin credentials: $ADMIN_USER / $ADMIN_PASS"

# Ask if user wants to open the app
read -p "Open the app in your browser? (y/n): " OPEN_APP
if [ "$OPEN_APP" = "y" ] || [ "$OPEN_APP" = "Y" ]; then
    heroku open -a $APP_NAME
fi

echo "✅ Deployment script completed successfully!"