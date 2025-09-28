# AI Prompt Gallery - Production Ready

A modern, full-stack AI prompt gallery with real-time updates, admin panel, and database persistence. Built with Node.js, Express, PostgreSQL, and Socket.IO.

![AI Prompt Gallery](https://img.shields.io/badge/Status-Production%20Ready-green)
![Node.js](https://img.shields.io/badge/Node.js-18.x-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue)
![Heroku](https://img.shields.io/badge/Deploy-Heroku%20Ready-purple)

## 🚀 Features

### Public Gallery
- **Modern Design**: Clean, responsive layout with consistent image ratios
- **Category Filtering**: Browse by Women, Men, Couples, Kids, Animals
- **One-Click Copy**: Copy prompts to clipboard instantly
- **Real-time Updates**: Gallery updates automatically when admin adds/edits/deletes prompts
- **Mobile Responsive**: Perfect on all devices

### Admin Panel
- **Secure Authentication**: JWT-based admin login
- **Add Prompts**: Easy form with image URL validation and preview
- **Manage Prompts**: View, edit, and delete existing prompts
- **Real-time Dashboard**: Live connection status and analytics
- **Image Validation**: Automatic validation of image URLs
- **Analytics**: Category breakdown and usage statistics

### Technical Features
- **Database Persistence**: All data stored in PostgreSQL (no browser storage)
- **Real-time Updates**: Socket.IO for instant gallery updates
- **Production Ready**: Optimized for Heroku deployment
- **Error Handling**: Comprehensive error handling and validation
- **Security**: Input sanitization, rate limiting, and secure headers

## 📁 Project Structure

```
ai-prompt-gallery/
├── public/                 # Frontend files
│   ├── index.html         # Public gallery
│   ├── admin.html         # Admin panel
│   ├── style.css          # Gallery styles
│   ├── admin.css          # Admin styles
│   ├── script.js          # Gallery JavaScript
│   └── admin.js           # Admin JavaScript
├── config/                # Configuration files
│   └── database.js        # Database connection
├── scripts/               # Database scripts
│   ├── migrate.js         # Database migrations
│   └── seed.js            # Seed data (15 sample prompts)
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── Procfile              # Heroku process file
├── .env.example          # Environment variables template
└── README.md             # This file
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18.x or higher
- PostgreSQL 15+ (or Heroku PostgreSQL)
- Git

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-prompt-gallery
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your values:
   ```env
   DATABASE_URL=postgresql://username:password@localhost:5432/prompt_gallery
   ADMIN_USER=admin
   ADMIN_PASS=your_secure_password
   JWT_SECRET=your_super_secret_jwt_key_here
   PORT=3000
   NODE_ENV=development
   ```

4. **Set up PostgreSQL database**
   ```bash
   # Create database
   createdb prompt_gallery
   
   # Run migrations
   npm run migrate
   
   # Seed with sample data
   npm run seed
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - Gallery: http://localhost:3000
   - Admin: http://localhost:3000/admin
   - Health Check: http://localhost:3000/health

## 🚀 Heroku Deployment

### Quick Deploy (Automated)

**Option 1: Use deployment script (Linux/Mac)**
```bash
chmod +x deploy.sh
./deploy.sh
```

**Option 2: Use deployment script (Windows)**
```cmd
deploy.bat
```

### Manual Deploy

1. **Install Heroku CLI and login**
   ```bash
   # Install Heroku CLI from https://devcenter.heroku.com/articles/heroku-cli
   heroku login
   ```

2. **Create Heroku app**
   ```bash
   heroku create your-app-name
   ```

3. **Add PostgreSQL addon**
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```

4. **Set environment variables**
   ```bash
   heroku config:set ADMIN_USER=admin
   heroku config:set ADMIN_PASS=your_secure_password
   heroku config:set JWT_SECRET=your_super_secret_jwt_key
   heroku config:set NODE_ENV=production
   ```

5. **Deploy to Heroku**
   ```bash
   git add .
   git commit -m "Deploy to Heroku"
   git push heroku main
   ```

6. **Set up database**
   ```bash
   heroku run npm run migrate
   heroku run npm run seed
   ```

7. **Open your app**
   ```bash
   heroku open
   ```

## 🔧 Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `ADMIN_USER` | Admin username | Yes | admin |
| `ADMIN_PASS` | Admin password | Yes | - |
| `JWT_SECRET` | JWT signing secret | Yes | - |
| `PORT` | Server port | No | 3000 |
| `NODE_ENV` | Environment mode | No | development |

## 📊 API Endpoints

### Public Endpoints
- `GET /` - Public gallery page
- `GET /admin` - Admin login page
- `GET /api/prompts` - Get all prompts
- `GET /health` - Health check

### Admin Endpoints (Requires Authentication)
- `POST /api/login` - Admin login
- `POST /api/prompts` - Add new prompt
- `PUT /api/prompts/:id` - Update prompt
- `DELETE /api/prompts/:id` - Delete prompt

### Real-time Events (Socket.IO)
- `promptAdded` - New prompt added
- `promptUpdated` - Prompt updated
- `promptDeleted` - Prompt deleted

## ✅ Manual QA Checklist

### 1. Basic Functionality Test
- [ ] Visit `/` - Gallery loads with 15 sample prompts
- [ ] Images display with consistent aspect ratios
- [ ] Category filters work (All, Women, Men, Couples, Kids, Animals)
- [ ] Copy buttons work and show success toast
- [ ] Gallery is responsive on mobile devices

### 2. Admin Panel Test
- [ ] Visit `/admin` - Login page displays
- [ ] Login with env credentials (ADMIN_USER/ADMIN_PASS)
- [ ] Dashboard loads with menu items
- [ ] Connection status shows "Connected"

### 3. Add Prompt Test
- [ ] Go to "Add New Prompt" section
- [ ] Fill form with valid data:
  - Image URL: `https://picsum.photos/id/1025/800/600`
  - Prompt: `Test prompt with more than 10 characters for validation`
  - Category: `Women`
- [ ] Click "Preview" - preview shows correctly
- [ ] Click "Add Prompt" - success toast appears
- [ ] Check main gallery - new prompt appears without refresh
- [ ] Admin table shows new prompt in "Manage Prompts"

### 4. Edit/Delete Test
- [ ] Go to "Manage Prompts" section
- [ ] Click "Edit" on any prompt
- [ ] Modal opens with current data
- [ ] Modify prompt text and save
- [ ] Check gallery - changes appear without refresh
- [ ] Click "Delete" on a prompt
- [ ] Confirm deletion
- [ ] Check gallery - prompt removed without refresh

### 5. Real-time Updates Test
- [ ] Open gallery in one browser tab
- [ ] Open admin in another tab
- [ ] Add/edit/delete prompt in admin
- [ ] Verify gallery updates instantly without manual refresh
- [ ] Check browser developer tools - no localStorage usage

### 6. Error Handling Test
- [ ] Try invalid image URL in admin
- [ ] Try prompt text less than 10 characters
- [ ] Try accessing admin endpoints without authentication
- [ ] Check error messages are user-friendly
Use any of these credentials to log in:
- **Username:** `admin` | **Password:** `admin123`
- **Username:** `raju` | **Password:** `raju123`
- **Username:** `owner` | **Password:** `owner123`

### 4. Adding New Prompts
1. Log in to the admin panel
2. Fill in the "Add New Prompt" form:
   - **Image URL**: Direct link to an AI-generated image
   - **Prompt Text**: The AI prompt used to generate the image
   - **Category**: Select appropriate category
3. Click "Preview" to see how it will look (optional)
4. Click "Add Prompt" to publish to the gallery

### 5. Managing Existing Prompts
1. Go to "Manage Prompts" section in admin panel
2. View all prompts in a table format
3. Use search and filter options to find specific prompts
4. Click "Edit" to modify a prompt
5. Click "Delete" to remove a prompt (with confirmation)

## File Structure

```
ai-prompt-gallery/
├── index.html              # Main gallery page
├── admin.html              # Admin login page
├── admin-dashboard.html    # Admin dashboard
├── styles.css              # All styles for the website
├── script.js               # Main gallery functionality
├── admin-login.js          # Admin authentication
├── admin-dashboard.js      # Admin panel functionality
└── README.md              # This file
```

## Technical Details

### Data Storage
- Uses browser's localStorage for data persistence
- All data is stored locally in the user's browser
- No server or database required

### Security
- Simple client-side authentication for demo purposes
- Admin session expires after 24 hours
- In production, use proper server-side authentication

### Image Requirements
- Images should be hosted externally (Unsplash, Imgur, etc.)
- Recommended aspect ratio: 4:3 or 3:4 for best layout
- Images should be accessible via direct URL

### Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Requires JavaScript enabled
- Responsive design works on mobile devices

## Sample Data

The website comes with sample prompts to demonstrate functionality:
- Professional business portraits
- Lifestyle photography
- Couple photography
- Children photography
- Wildlife photography

## Customization

### Changing Admin Credentials
Edit the `validateCredentials` function in `admin-login.js`:

```javascript
const validCredentials = [
    { username: 'your-username', password: 'your-password' }
];
```

### Adding New Categories
1. Update category options in HTML forms
2. Add new category buttons in the main gallery
3. Update CSS for consistent styling

### Styling Modifications
All styles are in `styles.css`. The design uses:
- Modern gradients and shadows
- Clean typography (Inter font)
- Responsive grid layouts
- Smooth transitions and hover effects

## 📝 Development Notes

### Adding New Categories
1. Update category options in `public/admin.html`
2. Update category buttons in `public/index.html`
3. Update validation in `server.js`
4. Update analytics in `public/admin.js`

### Customizing Styles
- Gallery styles: `public/style.css`
- Admin styles: `public/admin.css`
- Both use CSS Grid and Flexbox for responsiveness

### Database Schema
```sql
CREATE TABLE prompts (
    id SERIAL PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    image_url TEXT NOT NULL,
    prompt_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## 🔒 Security Features

- **Input Validation**: All inputs sanitized and validated
- **Rate Limiting**: API endpoints have rate limits
- **Secure Headers**: Helmet.js for security headers
- **JWT Authentication**: Secure admin authentication
- **SQL Injection Prevention**: Parameterized queries
- **XSS Prevention**: Input escaping and CSP headers

## 📈 Performance Features

- **Database Indexes**: Optimized queries with proper indexes
- **Compression**: Response compression for faster loading
- **Image Optimization**: Consistent aspect ratios and error handling
- **Connection Pooling**: PostgreSQL connection pool
- **Caching Headers**: Static file caching

## 🧪 Testing

### Manual Testing Commands
```bash
# Test API endpoints
curl -X GET http://localhost:3000/api/prompts
curl -X GET http://localhost:3000/health

# Test admin login
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Database Testing
```bash
# Check data integrity
npm run migrate
npm run seed

# Verify seed data
node -e "
const { pool } = require('./config/database');
pool.query('SELECT COUNT(*) FROM prompts').then(r => {
  console.log('Prompts count:', r.rows[0].count);
  process.exit(0);
});
"
```

## 📜 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

If you encounter any issues:

1. Check this README's troubleshooting section
2. Check Heroku logs: `heroku logs --tail`
3. Check browser console for JavaScript errors
4. Ensure all environment variables are set correctly

---

**🎉 Congratulations! You now have a production-ready AI Prompt Gallery with real-time updates and a fully functional admin panel.**