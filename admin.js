// Admin Panel JavaScript
class AdminPanel {
    constructor() {
        this.prompts = [];
        this.currentSection = 'add-prompt';
        this.editingPromptId = null;
        this.socket = null;
        this.isConnected = false;
        this.authToken = localStorage.getItem('admin_token');
        
        this.init();
    }

    async init() {
        console.log('🔐 Initializing Admin Panel...');
        
        // Check if already logged in
        if (this.authToken && this.isValidToken()) {
            this.showDashboard();
            this.setupDashboard();
        } else {
            this.showLogin();
            this.setupLogin();
        }
    }

    isValidToken() {
        // Simple token validation (in production, verify with server)
        try {
            const payload = JSON.parse(atob(this.authToken.split('.')[1]));
            return payload.exp > Date.now() / 1000;
        } catch {
            return false;
        }
    }

    showLogin() {
        document.getElementById('login-container').style.display = 'flex';
        document.getElementById('admin-dashboard').style.display = 'none';
    }

    showDashboard() {
        document.getElementById('login-container').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'flex';
    }

    setupLogin() {
        const loginForm = document.getElementById('login-form');
        loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const loginBtn = document.getElementById('login-btn');
        const btnText = loginBtn.querySelector('span');
        const btnIcon = loginBtn.querySelector('i');
        
        // Show loading state
        loginBtn.disabled = true;
        btnIcon.className = 'fas fa-spinner fa-spin';
        btnText.textContent = 'Logging in...';
        
        try {
            const formData = new FormData(e.target);
            const credentials = {
                username: formData.get('username'),
                password: formData.get('password')
            };

            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(credentials)
            });

            const result = await response.json();

            if (result.success) {
                this.authToken = result.token;
                localStorage.setItem('admin_token', result.token);
                
                this.showToast('Login successful!', 'success');
                
                setTimeout(() => {
                    this.showDashboard();
                    this.setupDashboard();
                }, 1000);
                
            } else {
                this.showToast(result.error || 'Login failed', 'error');
            }
            
        } catch (error) {
            console.error('Login error:', error);
            this.showToast('Connection error. Please try again.', 'error');
        } finally {
            // Reset button state
            loginBtn.disabled = false;
            btnIcon.className = 'fas fa-sign-in-alt';
            btnText.textContent = 'Login to Admin Panel';
        }
    }

    setupDashboard() {
        this.setupEventListeners();
        this.initializeSocket();
        this.loadPrompts();
        this.switchSection('add-prompt');
        
        console.log('✅ Admin dashboard initialized');
    }

    setupEventListeners() {
        // Menu navigation
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                this.switchSection(section);
            });
        });

        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.logout();
        });

        // Add prompt form
        const addForm = document.getElementById('add-prompt-form');
        addForm.addEventListener('submit', (e) => this.handleAddPrompt(e));

        // Edit prompt form
        const editForm = document.getElementById('edit-prompt-form');
        editForm.addEventListener('submit', (e) => this.handleEditPrompt(e));

        // Preview button
        document.getElementById('preview-btn').addEventListener('click', () => {
            this.previewPrompt();
        });

        // Modal close buttons
        document.getElementById('close-edit-modal').addEventListener('click', () => {
            this.closeEditModal();
        });
        
        document.getElementById('cancel-edit-btn').addEventListener('click', () => {
            this.closeEditModal();
        });

        // Search and filter
        document.getElementById('search-prompts').addEventListener('input', () => {
            this.renderPromptsTable();
        });
        
        document.getElementById('filter-category').addEventListener('change', () => {
            this.renderPromptsTable();
        });

        // Refresh button
        document.getElementById('refresh-btn').addEventListener('click', () => {
            this.loadPrompts();
        });

        // Image URL validation
        document.getElementById('image-url').addEventListener('input', (e) => {
            this.validateImageUrl(e.target.value);
        });

        // Character count for prompt text
        document.getElementById('prompt-text').addEventListener('input', (e) => {
            this.updateCharCount(e.target.value);
        });

        // Close modal when clicking outside
        document.getElementById('edit-modal').addEventListener('click', (e) => {
            if (e.target.id === 'edit-modal') {
                this.closeEditModal();
            }
        });
    }

    initializeSocket() {
        try {
            console.log('🔌 Connecting admin to Socket.IO...');
            this.socket = io();

            this.socket.on('connect', () => {
                console.log('✅ Admin connected to server');
                this.isConnected = true;
                this.updateConnectionStatus(true);
            });

            this.socket.on('disconnect', () => {
                console.log('❌ Admin disconnected from server');
                this.isConnected = false;
                this.updateConnectionStatus(false);
            });

            this.socket.on('connect_error', (error) => {
                console.error('❌ Admin connection error:', error);
                this.isConnected = false;
                this.updateConnectionStatus(false);
            });

        } catch (error) {
            console.error('❌ Socket initialization failed:', error);
            this.isConnected = false;
            this.updateConnectionStatus(false);
        }
    }

    updateConnectionStatus(connected) {
        const statusIcon = document.getElementById('admin-connection-status');
        const statusText = document.getElementById('admin-connection-text');
        const statusContainer = statusIcon.parentElement;
        
        if (connected) {
            statusContainer.className = 'connection-status connected';
            statusIcon.className = 'fas fa-circle';
            statusText.textContent = 'Connected';
        } else {
            statusContainer.className = 'connection-status disconnected';
            statusIcon.className = 'fas fa-circle';
            statusText.textContent = 'Disconnected';
        }
    }

    switchSection(sectionId) {
        // Update menu
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionId}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.admin-section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionId).classList.add('active');

        this.currentSection = sectionId;
        
        // Load section-specific content
        if (sectionId === 'manage-prompts') {
            this.renderPromptsTable();
        } else if (sectionId === 'analytics') {
            this.updateAnalytics();
        }
    }

    async loadPrompts() {
        try {
            const response = await fetch('/api/prompts');
            const result = await response.json();
            
            if (result.success) {
                this.prompts = result.data;
                console.log(`✅ Loaded ${this.prompts.length} prompts for admin`);
                
                if (this.currentSection === 'manage-prompts') {
                    this.renderPromptsTable();
                } else if (this.currentSection === 'analytics') {
                    this.updateAnalytics();
                }
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('❌ Failed to load prompts:', error);
            this.showToast('Failed to load prompts', 'error');
        }
    }

    async handleAddPrompt(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('add-submit-btn');
        const btnText = submitBtn.querySelector('span');
        const btnIcon = submitBtn.querySelector('i');
        
        // Show loading state
        submitBtn.disabled = true;
        btnIcon.className = 'fas fa-spinner fa-spin';
        btnText.textContent = 'Adding...';
        
        try {
            const formData = new FormData(e.target);
            const promptData = {
                category: formData.get('category'),
                image_url: formData.get('image_url'),
                prompt_text: formData.get('prompt_text')
            };

            // Validate data
            const errors = this.validatePromptData(promptData);
            if (errors.length > 0) {
                this.showToast(errors.join(', '), 'error');
                return;
            }

            const response = await fetch('/api/prompts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify(promptData)
            });

            const result = await response.json();

            if (result.success) {
                this.showToast('Prompt added successfully!', 'success');
                
                // Clear form
                e.target.reset();
                document.getElementById('preview-container').style.display = 'none';
                document.getElementById('char-count').textContent = '0';
                document.getElementById('url-validation').textContent = '';
                
                // Reload prompts
                await this.loadPrompts();
                
            } else {
                this.showToast(result.error || 'Failed to add prompt', 'error');
            }
            
        } catch (error) {
            console.error('Add prompt error:', error);
            this.showToast('Failed to add prompt', 'error');
        } finally {
            // Reset button state
            submitBtn.disabled = false;
            btnIcon.className = 'fas fa-plus';
            btnText.textContent = 'Add Prompt';
        }
    }

    async handleEditPrompt(e) {
        e.preventDefault();
        
        const promptId = document.getElementById('edit-prompt-id').value;
        const formData = new FormData(e.target);
        const promptData = {
            category: formData.get('category'),
            image_url: formData.get('image_url'),
            prompt_text: formData.get('prompt_text')
        };

        // Validate data
        const errors = this.validatePromptData(promptData);
        if (errors.length > 0) {
            this.showToast(errors.join(', '), 'error');
            return;
        }

        this.showLoading(true);

        try {
            const response = await fetch(`/api/prompts/${promptId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authToken}`
                },
                body: JSON.stringify(promptData)
            });

            const result = await response.json();

            if (result.success) {
                this.showToast('Prompt updated successfully!', 'success');
                this.closeEditModal();
                await this.loadPrompts();
            } else {
                this.showToast(result.error || 'Failed to update prompt', 'error');
            }
            
        } catch (error) {
            console.error('Update prompt error:', error);
            this.showToast('Failed to update prompt', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async deletePrompt(promptId) {
        if (!confirm('Are you sure you want to delete this prompt? This action cannot be undone.')) {
            return;
        }

        this.showLoading(true);

        try {
            const response = await fetch(`/api/prompts/${promptId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.authToken}`
                }
            });

            const result = await response.json();

            if (result.success) {
                this.showToast('Prompt deleted successfully!', 'success');
                await this.loadPrompts();
            } else {
                this.showToast(result.error || 'Failed to delete prompt', 'error');
            }
            
        } catch (error) {
            console.error('Delete prompt error:', error);
            this.showToast('Failed to delete prompt', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    validatePromptData(data) {
        const errors = [];
        
        if (!data.prompt_text || data.prompt_text.trim().length < 10) {
            errors.push('Prompt text must be at least 10 characters long');
        }
        
        if (!data.category) {
            errors.push('Category is required');
        }
        
        if (!data.image_url || !this.isValidImageUrl(data.image_url)) {
            errors.push('Valid image URL is required');
        }
        
        return errors;
    }

    isValidImageUrl(url) {
        try {
            new URL(url);
            return url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i) || 
                   url.includes('picsum.photos') || 
                   url.includes('images.unsplash.com') ||
                   url.includes('imgur.com');
        } catch {
            return false;
        }
    }

    validateImageUrl(url) {
        const validation = document.getElementById('url-validation');
        
        if (!url) {
            validation.textContent = '';
            return;
        }
        
        if (this.isValidImageUrl(url)) {
            validation.textContent = '✓ Valid image URL';
            validation.className = 'url-validation valid';
        } else {
            validation.textContent = '✗ Invalid image URL';
            validation.className = 'url-validation invalid';
        }
    }

    updateCharCount(text) {
        const charCount = document.getElementById('char-count');
        charCount.textContent = text.length;
        
        if (text.length < 10) {
            charCount.style.color = '#f56565';
        } else {
            charCount.style.color = '#48bb78';
        }
    }

    previewPrompt() {
        const imageUrl = document.getElementById('image-url').value.trim();
        const promptText = document.getElementById('prompt-text').value.trim();
        const category = document.getElementById('category').value;

        if (!imageUrl || !promptText || !category) {
            this.showToast('Please fill in all fields to preview', 'warning');
            return;
        }

        const previewContainer = document.getElementById('preview-container');
        const previewCard = document.getElementById('preview-card');

        previewCard.innerHTML = `
            <div class="prompt-image-container">
                <img src="${imageUrl}" alt="Preview" class="prompt-image" 
                     onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'320\\' height=\\'200\\' viewBox=\\'0 0 320 200\\'%3E%3Crect width=\\'320\\' height=\\'200\\' fill=\\'%23f7fafc\\'/%3E%3Ctext x=\\'160\\' y=\\'110\\' text-anchor=\\'middle\\' fill=\\'%23cbd5e0\\' font-family=\\'Arial\\' font-size=\\'16\\'%3EImage not available%3C/text%3E%3C/svg%3E'">
            </div>
            <div class="prompt-content">
                <p class="prompt-text">${this.escapeHtml(promptText)}</p>
                <div class="prompt-actions">
                    <button class="copy-btn" disabled>
                        <i class="fas fa-copy"></i>
                        Copy Prompt
                    </button>
                    <span class="prompt-category">${category}</span>
                </div>
            </div>
        `;

        previewContainer.style.display = 'block';
        previewContainer.scrollIntoView({ behavior: 'smooth' });
    }

    renderPromptsTable() {
        const tableContainer = document.getElementById('prompts-table');
        const filteredPrompts = this.getFilteredPrompts();
        
        if (filteredPrompts.length === 0) {
            tableContainer.innerHTML = `
                <div style="padding: 40px; text-align: center; color: #718096;">
                    <i class="fas fa-images" style="font-size: 48px; margin-bottom: 20px; opacity: 0.5;"></i>
                    <h3>No prompts found</h3>
                    <p>Try adjusting your search or filter criteria.</p>
                </div>
            `;
            return;
        }

        tableContainer.innerHTML = `
            <table class="table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Image</th>
                        <th>Category</th>
                        <th>Prompt</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${filteredPrompts.map(prompt => this.createTableRow(prompt)).join('')}
                </tbody>
            </table>
        `;

        // Add event listeners to action buttons
        tableContainer.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const promptId = parseInt(e.currentTarget.dataset.id);
                this.openEditModal(promptId);
            });
        });

        tableContainer.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const promptId = parseInt(e.currentTarget.dataset.id);
                this.deletePrompt(promptId);
            });
        });
    }

    createTableRow(prompt) {
        const date = new Date(prompt.created_at).toLocaleDateString();
        const time = new Date(prompt.created_at).toLocaleTimeString();
        const truncatedPrompt = prompt.prompt_text.length > 60 
            ? prompt.prompt_text.substring(0, 60) + '...' 
            : prompt.prompt_text;

        return `
            <tr>
                <td>#${prompt.id}</td>
                <td>
                    <img src="${prompt.image_url}" alt="Prompt" class="table-image"
                         onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'60\\' height=\\'60\\' viewBox=\\'0 0 60 60\\'%3E%3Crect width=\\'60\\' height=\\'60\\' fill=\\'%23f7fafc\\'/%3E%3Ctext x=\\'30\\' y=\\'35\\' text-anchor=\\'middle\\' fill=\\'%23cbd5e0\\' font-family=\\'Arial\\' font-size=\\'10\\'%3E404%3C/text%3E%3C/svg%3E'">
                </td>
                <td>
                    <span class="prompt-category">${prompt.category}</span>
                </td>
                <td>
                    <div style="max-width: 300px;" title="${this.escapeHtml(prompt.prompt_text)}">
                        ${this.escapeHtml(truncatedPrompt)}
                    </div>
                </td>
                <td>
                    <div>${date}</div>
                    <small style="color: #718096;">${time}</small>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="action-btn edit-btn" data-id="${prompt.id}">
                            <i class="fas fa-edit"></i>
                            Edit
                        </button>
                        <button class="action-btn delete-btn" data-id="${prompt.id}">
                            <i class="fas fa-trash"></i>
                            Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    getFilteredPrompts() {
        const categoryFilter = document.getElementById('filter-category')?.value || '';
        const searchTerm = document.getElementById('search-prompts')?.value.toLowerCase() || '';

        let filtered = this.prompts;

        if (categoryFilter) {
            filtered = filtered.filter(p => p.category === categoryFilter);
        }

        if (searchTerm) {
            filtered = filtered.filter(p => 
                p.prompt_text.toLowerCase().includes(searchTerm) ||
                p.category.toLowerCase().includes(searchTerm) ||
                p.id.toString().includes(searchTerm)
            );
        }

        return filtered;
    }

    openEditModal(promptId) {
        const prompt = this.prompts.find(p => p.id === promptId);
        if (!prompt) return;

        document.getElementById('edit-prompt-id').value = promptId;
        document.getElementById('edit-image-url').value = prompt.image_url;
        document.getElementById('edit-prompt-text').value = prompt.prompt_text;
        document.getElementById('edit-category').value = prompt.category;

        const modal = document.getElementById('edit-modal');
        modal.classList.add('show');
    }

    closeEditModal() {
        const modal = document.getElementById('edit-modal');
        modal.classList.remove('show');
        
        // Clear form
        document.getElementById('edit-prompt-form').reset();
        document.getElementById('edit-prompt-id').value = '';
    }

    updateAnalytics() {
        const totalPrompts = this.prompts.length;
        
        // Calculate today's prompts
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayPrompts = this.prompts.filter(p => 
            new Date(p.created_at) >= today
        ).length;
        
        // Calculate this week's prompts
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weeklyPrompts = this.prompts.filter(p => 
            new Date(p.created_at) >= weekAgo
        ).length;

        // Find most popular category
        const categoryCount = {};
        this.prompts.forEach(p => {
            categoryCount[p.category] = (categoryCount[p.category] || 0) + 1;
        });
        
        const popularCategory = Object.keys(categoryCount).length > 0
            ? Object.keys(categoryCount).reduce((a, b) => 
                categoryCount[a] > categoryCount[b] ? a : b
            )
            : '-';

        // Update analytics cards
        document.getElementById('total-prompts').textContent = totalPrompts;
        document.getElementById('recent-prompts').textContent = todayPrompts;
        document.getElementById('weekly-prompts').textContent = weeklyPrompts;
        document.getElementById('popular-category').textContent = popularCategory;

        // Update category breakdown
        this.renderCategoryStats(categoryCount);
    }

    renderCategoryStats(categoryCount) {
        const categories = ['Women', 'Men', 'Couple', 'Kids', 'Animals'];
        const statsContainer = document.getElementById('category-stats');

        statsContainer.innerHTML = categories.map(category => `
            <div class="category-stat">
                <div class="count">${categoryCount[category] || 0}</div>
                <div class="label">${category}</div>
            </div>
        `).join('');
    }

    showLoading(show) {
        const overlay = document.getElementById('loading-overlay');
        if (show) {
            overlay.classList.add('show');
        } else {
            overlay.classList.remove('show');
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        const toastIcon = toast.querySelector('i');
        
        toastMessage.textContent = message;
        
        // Update icon based on type
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle'
        };
        
        toastIcon.className = icons[type] || icons.success;
        toast.className = `toast ${type}`;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    logout() {
        localStorage.removeItem('admin_token');
        this.authToken = null;
        
        if (this.socket) {
            this.socket.disconnect();
        }
        
        this.showToast('Logged out successfully', 'success');
        
        setTimeout(() => {
            this.showLogin();
            this.setupLogin();
        }, 1000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize admin panel when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.adminPanel = new AdminPanel();
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.adminPanel && window.adminPanel.authToken) {
        window.adminPanel.loadPrompts();
    }
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('🚨 Admin error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('🚨 Admin unhandled promise rejection:', event.reason);
});