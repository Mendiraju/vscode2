const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const { pool } = require('./config/database');
const { migrate } = require('./scripts/migrate');
const { seed } = require('./scripts/seed');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  }
}));

app.use(compression());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit admin operations
  message: 'Too many admin requests, please try again later.'
});

app.use('/api/', limiter);
app.use('/api/admin/', adminLimiter);

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('👤 New client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('👋 Client disconnected:', socket.id);
  });
});

// Helper function to broadcast updates
function broadcastUpdate(event, data) {
  io.emit(event, data);
  console.log(`📡 Broadcasted ${event}:`, data);
}

// Authentication middleware
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

function authenticateAdmin(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ success: false, error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
}

// Validation helpers
const validator = require('validator');

function validateImageUrl(url) {
  if (!validator.isURL(url, { protocols: ['http', 'https'] })) {
    return false;
  }
  
  // Check for image extensions or common image hosting patterns
  const imagePatterns = [
    /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i,
    /picsum\.photos/i,
    /unsplash\.com/i,
    /imgur\.com/i,
    /images\./i
  ];
  
  return imagePatterns.some(pattern => pattern.test(url));
}

function validatePromptData(data) {
  const errors = [];
  
  if (!data.prompt_text || data.prompt_text.trim().length < 10) {
    errors.push('Prompt text must be at least 10 characters long');
  }
  
  if (!data.category || !['Women', 'Men', 'Couple', 'Kids', 'Animals'].includes(data.category)) {
    errors.push('Invalid category');
  }
  
  if (!data.image_url || !validateImageUrl(data.image_url)) {
    errors.push('Invalid image URL');
  }
  
  return errors;
}

// API Routes

// Admin login
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username and password required' });
    }
    
    // Check against environment credentials
    if (username === process.env.ADMIN_USER && password === process.env.ADMIN_PASS) {
      const token = jwt.sign(
        { username, isAdmin: true },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      res.json({ success: true, token, username });
    } else {
      res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get all prompts (public)
app.get('/api/prompts', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM prompts ORDER BY created_at DESC');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get prompts error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch prompts' });
  }
});

// Add new prompt (admin only)
app.post('/api/prompts', authenticateAdmin, async (req, res) => {
  try {
    const { category, image_url, prompt_text } = req.body;
    
    // Validate input
    const errors = validatePromptData({ category, image_url, prompt_text });
    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors.join(', ') });
    }
    
    // Insert into database
    const result = await pool.query(
      'INSERT INTO prompts (category, image_url, prompt_text) VALUES ($1, $2, $3) RETURNING *',
      [category, image_url, prompt_text.trim()]
    );
    
    const newPrompt = result.rows[0];
    
    // Broadcast to all connected clients
    broadcastUpdate('promptAdded', newPrompt);
    
    res.status(201).json({ success: true, data: newPrompt });
  } catch (error) {
    console.error('Add prompt error:', error);
    res.status(500).json({ success: false, error: 'Failed to add prompt' });
  }
});

// Update prompt (admin only)
app.put('/api/prompts/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { category, image_url, prompt_text } = req.body;
    
    // Validate input
    const errors = validatePromptData({ category, image_url, prompt_text });
    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors.join(', ') });
    }
    
    // Check if prompt exists
    const existingPrompt = await pool.query('SELECT * FROM prompts WHERE id = $1', [id]);
    if (existingPrompt.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Prompt not found' });
    }
    
    // Update prompt
    const result = await pool.query(
      'UPDATE prompts SET category = $1, image_url = $2, prompt_text = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4 RETURNING *',
      [category, image_url, prompt_text.trim(), id]
    );
    
    const updatedPrompt = result.rows[0];
    
    // Broadcast to all connected clients
    broadcastUpdate('promptUpdated', updatedPrompt);
    
    res.json({ success: true, data: updatedPrompt });
  } catch (error) {
    console.error('Update prompt error:', error);
    res.status(500).json({ success: false, error: 'Failed to update prompt' });
  }
});

// Delete prompt (admin only)
app.delete('/api/prompts/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if prompt exists
    const existingPrompt = await pool.query('SELECT * FROM prompts WHERE id = $1', [id]);
    if (existingPrompt.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Prompt not found' });
    }
    
    // Delete prompt
    await pool.query('DELETE FROM prompts WHERE id = $1', [id]);
    
    // Broadcast to all connected clients
    broadcastUpdate('promptDeleted', { id: parseInt(id) });
    
    res.json({ success: true, message: 'Prompt deleted successfully' });
  } catch (error) {
    console.error('Delete prompt error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete prompt' });
  }
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

// Serve frontend routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Initialize database and start server
async function startServer() {
  try {
    console.log('🚀 Starting AI Prompt Gallery server...');
    
    // Run migrations
    await migrate();
    
    // Run seed if database is empty
    await seed();
    
    // Start server
    server.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`🌐 Gallery: http://localhost:${PORT}`);
      console.log(`🔐 Admin: http://localhost:${PORT}/admin`);
      console.log(`📊 Health: http://localhost:${PORT}/health`);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();