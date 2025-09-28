#!/bin/bash
# vps-setup.sh - Automated VPS deployment script for AI Prompt Gallery

set -e

echo "🚀 Starting AI Prompt Gallery VPS Setup..."
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    print_warning "Running as root. This is not recommended for production."
fi

# Update system
print_status "Updating system packages..."
sudo apt update && sudo apt upgrade -y
print_success "System updated successfully"

# Install essential packages
print_status "Installing essential packages..."
sudo apt install -y curl build-essential git software-properties-common
print_success "Essential packages installed"

# Install Node.js 18.x
print_status "Installing Node.js 18.x..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
print_success "Node.js $(node --version) installed"

# Install PostgreSQL
print_status "Installing PostgreSQL..."
sudo apt update
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
print_success "PostgreSQL installed and started"

# Install PM2 for process management
print_status "Installing PM2 process manager..."
sudo npm install -g pm2
print_success "PM2 installed globally"

# Install Nginx
print_status "Installing Nginx web server..."
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
print_success "Nginx installed and started"

# Create application directory
print_status "Creating application directory..."
sudo mkdir -p /var/www/ai-prompt-gallery
sudo chown -R $USER:$USER /var/www/ai-prompt-gallery
print_success "Application directory created at /var/www/ai-prompt-gallery"

# Setup PostgreSQL database
print_status "Setting up PostgreSQL database..."
sudo -u postgres psql -c "CREATE DATABASE prompt_gallery;" 2>/dev/null || print_warning "Database may already exist"
sudo -u postgres psql -c "CREATE USER gallery_user WITH ENCRYPTED PASSWORD 'gallery_pass_2025';" 2>/dev/null || print_warning "User may already exist"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE prompt_gallery TO gallery_user;"
sudo -u postgres psql -c "ALTER USER gallery_user CREATEDB;"
print_success "PostgreSQL database configured"

# Configure firewall
print_status "Configuring UFW firewall..."
sudo ufw --force enable
sudo ufw allow 22  # SSH
sudo ufw allow 80  # HTTP
sudo ufw allow 443 # HTTPS
print_success "Firewall configured"

# Create Nginx configuration
print_status "Creating Nginx configuration..."
sudo tee /etc/nginx/sites-available/ai-prompt-gallery > /dev/null <<EOF
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # WebSocket support for Socket.IO
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
EOF

# Enable Nginx site
sudo ln -sf /etc/nginx/sites-available/ai-prompt-gallery /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
print_success "Nginx configured and restarted"

# Setup PM2 startup
print_status "Configuring PM2 startup..."
pm2 startup > /tmp/pm2_startup.sh 2>&1
if grep -q "sudo env PATH" /tmp/pm2_startup.sh; then
    grep "sudo env PATH" /tmp/pm2_startup.sh | bash
    print_success "PM2 startup configured"
else
    print_warning "PM2 startup may need manual configuration"
fi

print_success "🎉 VPS setup completed successfully!"
echo ""
echo "========================================"
echo "📋 NEXT STEPS:"
echo "========================================"
echo "1. Upload your AI Prompt Gallery files to: /var/www/ai-prompt-gallery/"
echo "2. Create .env file with your configuration"
echo "3. Run: cd /var/www/ai-prompt-gallery && npm install"
echo "4. Run: npm run migrate && npm run seed"
echo "5. Start app: pm2 start server.js --name ai-gallery"
echo "6. Save PM2 config: pm2 save"
echo ""
echo "🌐 Your server will be accessible at: http://$(curl -s ifconfig.me)"
echo "🔧 Database: prompt_gallery (user: gallery_user, pass: gallery_pass_2025)"
echo ""
echo "📁 Project directory: /var/www/ai-prompt-gallery"
echo "🔄 Manage with: pm2 status | pm2 logs | pm2 restart ai-gallery"
echo "========================================"