@echo off
REM Heroku Deployment Script for Windows
REM Run this script to deploy to Heroku

echo 🚀 Starting Heroku deployment for AI Prompt Gallery...

REM Check if Heroku CLI is installed
heroku --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Heroku CLI is not installed. Please install it from https://devcenter.heroku.com/articles/heroku-cli
    pause
    exit /b 1
)

REM Check if logged in to Heroku
heroku auth:whoami >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Not logged in to Heroku. Please run 'heroku login' first.
    pause
    exit /b 1
)

REM Get app name from user or use default
set /p APP_NAME="Enter your Heroku app name (or press Enter for auto-generated): "
if "%APP_NAME%"=="" (
    for /f %%i in ('powershell -command "Get-Date -UFormat %%s"') do set timestamp=%%i
    set APP_NAME=ai-prompt-gallery-!timestamp!
)

echo 📱 Creating Heroku app: %APP_NAME%

REM Create Heroku app
heroku create %APP_NAME%

REM Add PostgreSQL addon
echo 🗄️ Adding PostgreSQL database...
heroku addons:create heroku-postgresql:mini -a %APP_NAME%

REM Set environment variables
echo 🔧 Setting environment variables...

REM Get admin credentials
set /p ADMIN_USER="Enter admin username (default: admin): "
if "%ADMIN_USER%"=="" set ADMIN_USER=admin

set /p ADMIN_PASS="Enter admin password (default: admin123): "
if "%ADMIN_PASS%"=="" set ADMIN_PASS=admin123

REM Generate JWT secret (simple version for Windows)
set JWT_SECRET=super_secret_jwt_key_change_this_in_production_%RANDOM%_%RANDOM%

REM Set environment variables
heroku config:set ADMIN_USER="%ADMIN_USER%" -a %APP_NAME%
heroku config:set ADMIN_PASS="%ADMIN_PASS%" -a %APP_NAME%
heroku config:set JWT_SECRET="%JWT_SECRET%" -a %APP_NAME%
heroku config:set NODE_ENV=production -a %APP_NAME%

echo ✅ Environment variables set successfully!

REM Deploy to Heroku
echo 🚀 Deploying to Heroku...
git add .
git commit -m "Deploy AI Prompt Gallery to Heroku"

REM Add Heroku remote
heroku git:remote -a %APP_NAME%

git push heroku main

REM Run database migrations and seeding
echo 🗄️ Setting up database...
heroku run npm run migrate -a %APP_NAME%
heroku run npm run seed -a %APP_NAME%

REM Complete
echo 🎉 Deployment complete!
echo 🌐 Your app is available at: https://%APP_NAME%.herokuapp.com
echo 🔐 Admin panel: https://%APP_NAME%.herokuapp.com/admin
echo 👤 Admin credentials: %ADMIN_USER% / %ADMIN_PASS%

REM Ask if user wants to open the app
set /p OPEN_APP="Open the app in your browser? (y/n): "
if /i "%OPEN_APP%"=="y" heroku open -a %APP_NAME%

echo ✅ Deployment script completed successfully!
pause