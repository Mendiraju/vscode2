// AI Prompt Gallery - Main JavaScript
class PromptGallery {
    constructor() {
        this.prompts = [];
        this.currentCategory = 'all';
        this.socket = null;
        this.isConnected = false;
        this.retryCount = 0;
        this.maxRetries = 5;
        
        this.init();
    }

    async init() {
        console.log('🚀 Initializing AI Prompt Gallery...');
        
        this.setupEventListeners();
        this.initializeSocket();
        await this.loadPromptsFromAPI();
        this.updateUI();
        
        console.log('✅ Gallery initialized successfully');
    }

    setupEventListeners() {
        // Category filter buttons
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.currentTarget.dataset.category;
                this.filterByCategory(category);
            });
        });

        // Handle page visibility changes
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isConnected) {
                this.loadPromptsFromAPI();
            }
        });

        // Handle connection status click
        document.getElementById('connection-status').addEventListener('click', () => {
            this.showConnectionModal();
        });
    }

    initializeSocket() {
        try {
            console.log('🔌 Connecting to Socket.IO server...');
            this.socket = io();

            this.socket.on('connect', () => {
                console.log('✅ Connected to server');
                this.isConnected = true;
                this.retryCount = 0;
                this.updateConnectionStatus(true);
            });

            this.socket.on('disconnect', () => {
                console.log('❌ Disconnected from server');
                this.isConnected = false;
                this.updateConnectionStatus(false);
            });

            this.socket.on('connect_error', (error) => {
                console.error('❌ Connection error:', error);
                this.isConnected = false;
                this.updateConnectionStatus(false);
                this.handleReconnect();
            });

            // Real-time event listeners
            this.socket.on('promptAdded', (prompt) => {
                console.log('📥 New prompt received:', prompt);
                this.handlePromptAdded(prompt);
                this.showToast('New prompt added!', 'success');
            });

            this.socket.on('promptUpdated', (prompt) => {
                console.log('📝 Prompt updated:', prompt);
                this.handlePromptUpdated(prompt);
                this.showToast('Prompt updated!', 'success');
            });

            this.socket.on('promptDeleted', (data) => {
                console.log('🗑️ Prompt deleted:', data);
                this.handlePromptDeleted(data.id);
                this.showToast('Prompt deleted!', 'warning');
            });

        } catch (error) {
            console.error('❌ Socket initialization failed:', error);
            this.isConnected = false;
            this.updateConnectionStatus(false);
        }
    }

    handleReconnect() {
        if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            const delay = Math.min(1000 * Math.pow(2, this.retryCount), 30000);
            
            console.log(`🔄 Reconnecting in ${delay}ms (attempt ${this.retryCount}/${this.maxRetries})`);
            
            setTimeout(() => {
                if (!this.isConnected) {
                    this.socket.connect();
                }
            }, delay);
        }
    }

    updateConnectionStatus(connected) {
        const indicator = document.getElementById('connection-status');
        const statusText = document.querySelector('.live-updates span');
        
        if (connected) {
            indicator.className = 'live-indicator connected';
            statusText.textContent = 'Live Updates';
        } else {
            indicator.className = 'live-indicator disconnected';
            statusText.textContent = 'Offline';
        }
    }

    async loadPromptsFromAPI() {
        try {
            console.log('📡 Loading prompts from API...');
            
            const response = await fetch('/api/prompts');
            const result = await response.json();
            
            if (result.success) {
                this.prompts = result.data;
                console.log(`✅ Loaded ${this.prompts.length} prompts`);
                this.renderGallery();
                this.updateCounts();
            } else {
                throw new Error(result.error || 'Failed to load prompts');
            }
            
        } catch (error) {
            console.error('❌ Failed to load prompts:', error);
            this.showToast('Failed to load prompts. Please refresh the page.', 'error');
            this.showFallbackData();
        }
    }

    showFallbackData() {
        // Show a message when API is unavailable
        const gallery = document.getElementById('gallery');
        gallery.innerHTML = `
            <div class="loading-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to load prompts</h3>
                <p>Please check your connection and refresh the page.</p>
                <button onclick="window.location.reload()" class="copy-btn" style="margin-top: 20px;">
                    <i class="fas fa-refresh"></i>
                    Refresh Page
                </button>
            </div>
        `;
    }

    handlePromptAdded(prompt) {
        this.prompts.unshift(prompt);
        this.renderGallery();
        this.updateCounts();
    }

    handlePromptUpdated(updatedPrompt) {
        const index = this.prompts.findIndex(p => p.id === updatedPrompt.id);
        if (index !== -1) {
            this.prompts[index] = updatedPrompt;
            this.renderGallery();
            this.updateCounts();
        }
    }

    handlePromptDeleted(deletedId) {
        this.prompts = this.prompts.filter(p => p.id !== deletedId);
        this.renderGallery();
        this.updateCounts();
    }

    filterByCategory(category) {
        this.currentCategory = category;
        
        // Update active button
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-category="${category}"]`).classList.add('active');
        
        this.renderGallery();
    }

    getFilteredPrompts() {
        if (this.currentCategory === 'all') {
            return this.prompts;
        }
        return this.prompts.filter(prompt => prompt.category === this.currentCategory);
    }

    renderGallery() {
        const gallery = document.getElementById('gallery');
        const emptyState = document.getElementById('empty-state');
        const filteredPrompts = this.getFilteredPrompts();

        if (filteredPrompts.length === 0) {
            gallery.innerHTML = '';
            emptyState.style.display = 'block';
            this.updateShowingText(0);
            return;
        }

        emptyState.style.display = 'none';
        this.updateShowingText(filteredPrompts.length);

        gallery.innerHTML = filteredPrompts.map(prompt => this.createPromptCard(prompt)).join('');

        // Add event listeners to copy buttons
        gallery.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const promptText = e.currentTarget.dataset.prompt;
                this.copyToClipboard(promptText);
            });
        });

        // Add image loading handlers
        gallery.querySelectorAll('.prompt-image').forEach(img => {
            img.addEventListener('load', (e) => {
                e.target.style.opacity = '1';
                const loader = e.target.parentElement.querySelector('.image-loading');
                if (loader) loader.style.display = 'none';
            });

            img.addEventListener('error', (e) => {
                e.target.src = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240' viewBox='0 0 320 240'%3E%3Crect width='320' height='240' fill='%23f7fafc'/%3E%3Ctext x='160' y='130' text-anchor='middle' fill='%23cbd5e0' font-family='Arial' font-size='16'%3EImage not available%3C/text%3E%3C/svg%3E`;
                const loader = e.target.parentElement.querySelector('.image-loading');
                if (loader) loader.style.display = 'none';
            });
        });
    }

    createPromptCard(prompt) {
        const formattedDate = new Date(prompt.created_at).toLocaleDateString();
        
        return `
            <div class="prompt-card">
                <div class="prompt-image-container">
                    <div class="image-loading">
                        <i class="fas fa-spinner fa-spin"></i>
                    </div>
                    <img src="${prompt.image_url}" alt="AI Generated Image" class="prompt-image" style="opacity: 0;">
                </div>
                <div class="prompt-content">
                    <p class="prompt-text">${this.escapeHtml(prompt.prompt_text)}</p>
                    <div class="prompt-actions">
                        <button class="copy-btn" data-prompt="${this.escapeHtml(prompt.prompt_text)}">
                            <i class="fas fa-copy"></i>
                            Copy Prompt
                        </button>
                        <span class="prompt-category">${prompt.category}</span>
                    </div>
                </div>
            </div>
        `;
    }

    updateShowingText(count) {
        const showingText = document.getElementById('showing-text');
        if (count === 0) {
            showingText.textContent = 'No prompts found';
        } else {
            const categoryText = this.currentCategory === 'all' ? '' : ` in ${this.currentCategory}`;
            showingText.textContent = `Showing ${count} prompt${count !== 1 ? 's' : ''}${categoryText}`;
        }
    }

    updateCounts() {
        const categories = ['all', 'Women', 'Men', 'Couple', 'Kids', 'Animals'];
        
        categories.forEach(category => {
            const count = category === 'all' 
                ? this.prompts.length 
                : this.prompts.filter(p => p.category === category).length;
            
            const countElement = document.getElementById(`count-${category.toLowerCase()}`);
            if (countElement) {
                countElement.textContent = count;
            }
        });

        // Update total prompts count in header
        const totalCount = this.prompts.length;
        document.getElementById('prompts-count').textContent = `${totalCount} Prompt${totalCount !== 1 ? 's' : ''} Available`;
    }

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Prompt copied to clipboard!', 'success');
        } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showToast('Prompt copied to clipboard!', 'success');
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

    showConnectionModal() {
        const modal = document.getElementById('connection-modal');
        const icon = document.getElementById('connection-icon');
        const message = document.getElementById('connection-message');
        
        if (this.isConnected) {
            icon.className = 'fas fa-wifi';
            icon.style.color = '#48bb78';
            message.textContent = 'Connected to server. Real-time updates are active.';
        } else {
            icon.className = 'fas fa-wifi-slash';
            icon.style.color = '#f56565';
            message.textContent = 'Disconnected from server. Trying to reconnect...';
        }
        
        modal.classList.add('show');
        
        setTimeout(() => {
            modal.classList.remove('show');
        }, 3000);
    }

    updateUI() {
        this.renderGallery();
        this.updateCounts();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the gallery when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.promptGallery = new PromptGallery();
});

// Handle page visibility changes to refresh connection
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.promptGallery && !window.promptGallery.isConnected) {
        console.log('🔄 Page visible, attempting to reconnect...');
        window.promptGallery.initializeSocket();
    }
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('🚨 Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('🚨 Unhandled promise rejection:', event.reason);
});