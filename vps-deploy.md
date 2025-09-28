# VPS Deployment Guide - AI Prompt Gallery

This guide will help you deploy your AI Prompt Gallery on any VPS (Ubuntu/CentOS/Debian).

## 🔧 VPS Requirements

**Minimum Specifications:**
- **RAM**: 1GB (2GB recommended)
- **Storage**: 10GB+ available space
- **OS**: Ubuntu 20.04+, CentOS 8+, or Debian 11+
- **Network**: Public IP address
- **Access**: SSH root or sudo access

## 🚀 Quick VPS Deployment

### Option 1: Automated Setup Script

Create and run this script on your VPS:

```bash
#!/bin/bash
# vps-setup.sh - Automated deployment script

echo "🚀 Setting up AI Prompt Gallery on VPS..."

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt update
sudo apt install -y postgresql postgresql-contrib

# Install PM2 for process management
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Create application directory
sudo mkdir -p /var/www/ai-prompt-gallery
cd /var/www/ai-prompt-gallery

# Clone your project (replace with your git repo URL)
# git clone <your-repo-url> .

echo "✅ System setup complete!"
echo "📁 Upload your project files to /var/www/ai-prompt-gallery/"
echo "🔧 Configure database and environment variables"
echo "▶️ Run: npm install && npm run migrate && npm run seed"
echo "🚀 Start with: pm2 start server.js --name ai-gallery"
```

### Option 2: Manual Step-by-Step Setup

## 📋 Step-by-Step VPS Setup

### 1. Connect to Your VPS
```bash
ssh root@your-vps-ip
# or
ssh your-username@your-vps-ip
```

### 2. Update System & Install Dependencies
```bash
# Update package manager
sudo apt update && sudo apt upgrade -y

# Install curl and build tools
sudo apt install -y curl build-essential git
```

### 3. Install Node.js 18.x
```bash
# Add NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -

# Install Node.js
sudo apt-get install -y nodejs

# Verify installation
node --version  # Should show v18.x.x
npm --version   # Should show 9.x.x
```

### 4. Install PostgreSQL
```bash
# Install PostgreSQL
sudo apt update
sudo apt install -y postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql -c "CREATE DATABASE prompt_gallery;"
sudo -u postgres psql -c "CREATE USER gallery_user WITH ENCRYPTED PASSWORD 'your_secure_db_password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE prompt_gallery TO gallery_user;"
sudo -u postgres psql -c "ALTER USER gallery_user CREATEDB;"
```

### 5. Install Process Manager (PM2)
```bash
# Install PM2 globally
sudo npm install -g pm2

# Setup PM2 to start on boot
pm2 startup
# Follow the command it gives you (usually sudo env PATH=$PATH:...)
```

### 6. Install Nginx (Reverse Proxy)
```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Check status
sudo systemctl status nginx
```

### 7. Upload Your Project Files
```bash
# Create application directory
sudo mkdir -p /var/www/ai-prompt-gallery
cd /var/www/ai-prompt-gallery

# Method 1: Git clone (if you have a repository)
git clone <your-repository-url> .

# Method 2: Upload via SCP from your local machine
# Run this from your local machine:
# scp -r /path/to/your/project/* user@your-vps-ip:/var/www/ai-prompt-gallery/

# Set proper permissions
sudo chown -R $USER:$USER /var/www/ai-prompt-gallery
```

### 8. Configure Environment Variables
```bash
cd /var/www/ai-prompt-gallery

# Create .env file
cp .env.example .env

# Edit environment variables
nano .env
```

**Edit your `.env` file:**
```env
DATABASE_URL=postgresql://gallery_user:your_secure_db_password@localhost:5432/prompt_gallery
ADMIN_USER=admin
ADMIN_PASS=your_admin_password
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters
PORT=3000
NODE_ENV=production
```

### 9. Install Dependencies & Setup Database
```bash
# Install npm dependencies
npm install

# Run database migrations
npm run migrate

# Seed with sample data
npm run seed
```

### 10. Configure Nginx Reverse Proxy
```bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/ai-prompt-gallery
```

**Add this configuration:**
```nginx
server {
    listen 80;
    server_name your-domain.com your-vps-ip;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # WebSocket support for Socket.IO
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

**Enable the site:**
```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/ai-prompt-gallery /etc/nginx/sites-enabled/

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### 11. Start the Application
```bash
cd /var/www/ai-prompt-gallery

# Start with PM2
pm2 start server.js --name "ai-gallery"

# Save PM2 configuration
pm2 save
```

### 12. Configure Firewall
```bash
# Allow HTTP, HTTPS, and SSH
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

## 🔒 Optional: SSL Certificate (HTTPS)

### Install Let's Encrypt SSL
```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate (replace your-domain.com)
sudo certbot --nginx -d your-domain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

## 📊 VPS Management Commands

### Application Management
```bash
# Check application status
pm2 status

# View logs
pm2 logs ai-gallery

# Restart application
pm2 restart ai-gallery

# Stop application
pm2 stop ai-gallery

# Monitor application
pm2 monit
```

### Database Management
```bash
# Connect to PostgreSQL
sudo -u postgres psql prompt_gallery

# Backup database
pg_dump -U gallery_user -h localhost prompt_gallery > backup.sql

# Restore database
psql -U gallery_user -h localhost prompt_gallery < backup.sql
```

### System Monitoring
```bash
# Check system resources
htop

# Check disk usage
df -h

# Check memory usage
free -h

# Check application port
netstat -tlnp | grep :3000
```

## 🌐 Access Your Application

Once deployed, you can access your AI Prompt Gallery at:

- **HTTP**: `http://your-vps-ip` or `http://your-domain.com`
- **HTTPS**: `https://your-domain.com` (if SSL configured)
- **Admin Panel**: `http://your-domain.com/admin`

## 🔧 Troubleshooting

### Application Won't Start
```bash
# Check Node.js version
node --version

# Check application logs
pm2 logs ai-gallery

# Check if port is available
netstat -tlnp | grep :3000
```

### Database Connection Issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test database connection
psql -U gallery_user -h localhost -d prompt_gallery -c "SELECT 1;"
```

### Nginx Issues
```bash
# Check Nginx status
sudo systemctl status nginx

# Test Nginx configuration
sudo nginx -t

# Check Nginx logs
sudo tail -f /var/log/nginx/error.log
```

## 🔄 Updates & Maintenance

### Update Application
```bash
cd /var/www/ai-prompt-gallery

# Pull latest changes (if using git)
git pull origin main

# Install new dependencies
npm install

# Restart application
pm2 restart ai-gallery
```

### Regular Maintenance
```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Update Node.js packages
npm update

# Clean PM2 logs
pm2 flush

# Backup database regularly
pg_dump -U gallery_user -h localhost prompt_gallery > "backup-$(date +%Y%m%d).sql"
```

## 💰 VPS Provider Recommendations

**Budget Options ($5-10/month):**
- DigitalOcean Droplet (1GB RAM)
- Linode Nanode (1GB RAM)
- Vultr Regular Performance (1GB RAM)

**Mid-range ($10-20/month):**
- DigitalOcean Droplet (2GB RAM)
- AWS Lightsail (2GB RAM)
- Hetzner Cloud (2GB RAM)

**All providers support Ubuntu 20.04+ and have good documentation for server setup.**

---

## ✅ Deployment Checklist

- [ ] VPS created with Ubuntu 20.04+
- [ ] SSH access configured
- [ ] Node.js 18.x installed
- [ ] PostgreSQL installed and configured
- [ ] PM2 installed for process management
- [ ] Nginx installed and configured
- [ ] Project files uploaded
- [ ] Environment variables configured
- [ ] Database migrated and seeded
- [ ] Application started with PM2
- [ ] Firewall configured
- [ ] SSL certificate installed (optional)
- [ ] Domain name pointed to VPS IP (optional)

**🎉 Your AI Prompt Gallery is now running on your VPS!**