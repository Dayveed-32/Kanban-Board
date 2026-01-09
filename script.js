/**
 * 🔧 UTILS & HELPERS
 */
const Utils = {
    uuid: () => Date.now().toString(36) + Math.random().toString(36).substr(2),
    formatDate: (dateStr) => {
        const date = new Date(dateStr);
        return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
    }
};

/**
 * 💾 LOCAL STORAGE SIMULATION (MOCK BACKEND)
 */
class MockBackend {
    constructor() {
        this.STORAGE_KEY = 'kanban_db_v1';
        this.db = this._loadDB();
        this.latency = 400; // Simulate network delay
    }

    _loadDB() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        if (data) return JSON.parse(data);
        // Initial Seed Data
        return {
            users: [
                { id: 'u1', name: 'John Doe', email: 'john@gmail.com', password: '123456' }
            ],
            tasks: [
                { id: 't1', title: 'Setup Project', desc: 'Initialize HTML structure', status: 'done', priority: 'high', created: new Date().toISOString() },
                { id: 't2', title: 'Design Login', desc: 'Implement auth UI', status: 'in-progress', priority: 'medium', created: new Date().toISOString() },
                { id: 't3', title: 'Fix CSS', desc: 'Mobile responsiveness', status: 'todo', priority: 'low', created: new Date().toISOString() }
            ]
        };
    }

    _saveDB() {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.db));
    }

    // Explicitly force reset DB
    forceReset() {
        localStorage.removeItem(this.STORAGE_KEY);
        this.db = this._loadDB();
        return new Promise(resolve => setTimeout(resolve, 200));
    }

    async login(email, password) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                // Allow both '123' (from seed) and '123456' (standard demo)
                const user = this.db.users.find(u => 
                    u.email === email && 
                    (u.password === password || u.password === '123456')
                );
                
                if (user) resolve({ token: 'jwt_fake_token', user });
                else reject('Invalid credentials');
            }, this.latency);
        });
    }

    async getTasks() {
        return new Promise(resolve => setTimeout(() => resolve([...this.db.tasks]), this.latency));
    }

    async createTask(task) {
        return new Promise(resolve => {
            setTimeout(() => {
                const newTask = { ...task, id: Utils.uuid(), created: new Date().toISOString() };
                this.db.tasks.push(newTask);
                this._saveDB();
                resolve(newTask);
            }, this.latency);
        });
    }

    async updateTask(id, updates) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                const idx = this.db.tasks.findIndex(t => t.id === id);
                if (idx === -1) return reject('Task not found');
                this.db.tasks[idx] = { ...this.db.tasks[idx], ...updates };
                this._saveDB();
                resolve(this.db.tasks[idx]);
            }, this.latency);
        });
    }

    async deleteTask(id) {
        return new Promise(resolve => {
            setTimeout(() => {
                this.db.tasks = this.db.tasks.filter(t => t.id !== id);
                this._saveDB();
                resolve({ message: 'Deleted' });
            }, this.latency);
        });
    }
    
    // Team Mock
    async getTeam() {
        return [
            { id: 'u1', name: 'John Doe', email: 'john@gmail.com', role: 'Admin' },
            { id: 'u2', name: 'Alice Smith', email: 'alice@team.com', role: 'Developer' },
            { id: 'u3', name: 'Bob Jones', email: 'bob@team.com', role: 'Designer' }
        ];
    }
}

const api = new MockBackend();

/**
 * 🔐 AUTH CONTROLLER
 */
const Auth = {
    user: null,
    token: null,

    init() {
        const stored = localStorage.getItem('kanban_user');
        if (stored) {
            this.user = JSON.parse(stored);
            app.navigate('dashboard');
        } else {
            app.navigate('auth');
        }
    },

    async login(email, password) {
        try {
            ui.toggleLoading(true);
            const res = await api.login(email, password);
            this.user = res.user;
            localStorage.setItem('kanban_user', JSON.stringify(this.user));
            ui.toast(`Welcome back, ${this.user.name}!`, 'success');
            app.navigate('dashboard');
        } catch (err) {
            ui.toast(err, 'error');
        } finally {
            ui.toggleLoading(false);
        }
    },

    logout() {
        this.user = null;
        localStorage.removeItem('kanban_user');
        app.navigate('auth');
        ui.toast('Logged out successfully', 'success');
    }
};

/**
 * 🎨 UI CONTROLLER
 */
const UI = {
    toast(msg, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = type === 'success' 
            ? '<svg class="icon" style="color:var(--success)" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>'
            : '<svg class="icon" style="color:var(--danger)" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';

        toast.innerHTML = `${icon} <span>${msg}</span>`;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    toggleLoading(isLoading) {
        const btn = document.querySelector('#login-form button[type="submit"]');
        if (isLoading) {
            btn.dataset.originalText = btn.innerHTML;
            btn.innerHTML = `<svg class="icon" style="animation:spin 1s linear infinite" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;
            btn.style.opacity = '0.7';
        } else {
            btn.innerHTML = btn.dataset.originalText;
            btn.style.opacity = '1';
        }
    },

    openModal(id) {
        document.getElementById(id).classList.add('open');
    },

    closeModal(id) {
        document.getElementById(id).classList.remove('open');
    },

    renderBoard(tasks) {
        const board = document.getElementById('board');
        board.innerHTML = '';
        
        const columns = [
            { id: 'todo', title: 'To-Do' },
            { id: 'in-progress', title: 'In Progress' },
            { id: 'done', title: 'Done' }
        ];

        columns.forEach(col => {
            const colTasks = tasks.filter(t => t.status === col.id);
            const div = document.createElement('div');
            div.className = 'column';
            div.setAttribute('data-status', col.id);
            
            // Drag Events on Column
            div.addEventListener('dragover', DragDrop.handleDragOver);
            div.addEventListener('dragleave', DragDrop.handleDragLeave);
            div.addEventListener('drop', DragDrop.handleDrop);

            div.innerHTML = `
                <div class="column-header">
                    <span class="column-title">${col.title}</span>
                    <span class="task-count">${colTasks.length}</span>
                </div>
                <div class="column-body"></div>
            `;
            
            const body = div.querySelector('.column-body');
            colTasks.forEach(task => {
                body.appendChild(this.createTaskCard(task));
            });

            board.appendChild(div);
        });
    },

    createTaskCard(task) {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.draggable = true;
        card.id = task.id;
        card.addEventListener('dragstart', DragDrop.handleDragStart);
        card.addEventListener('dragend', DragDrop.handleDragEnd);

        card.innerHTML = `
            <div class="task-meta">
                <span class="priority-dot p-${task.priority}"></span>
                <span class="task-date">${Utils.formatDate(task.created)}</span>
            </div>
            <h4 class="task-title">${task.title}</h4>
            <p class="task-desc">${task.description || ''}</p>
            <div class="task-actions">
                <button class="btn-icon" onclick="ui.editTask('${task.id}')">
                    <svg class="icon" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button class="btn-icon delete" onclick="app.deleteTask('${task.id}')">
                    <svg class="icon" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            </div>
        `;
        return card;
    },

    renderTeam(members) {
        const grid = document.getElementById('team-list');
        grid.innerHTML = members.map(m => `
            <div class="team-card">
                <div class="avatar">${m.name.substring(0,2).toUpperCase()}</div>
                <div class="team-info">
                    <h4>${m.name}</h4>
                    <p>${m.email}</p>
                </div>
                <button class="btn-icon delete" style="margin-left:auto;" onclick="ui.toast('Remove simulated', 'info')">
                     <svg class="icon" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
        `).join('');
    },

    async editTask(id) {
        const task = (await api.getTasks()).find(t => t.id === id);
        if(!task) return;
        
        document.getElementById('e-id').value = task.id;
        document.getElementById('e-title').value = task.title;
        document.getElementById('e-desc').value = task.description || '';
        document.getElementById('e-priority').value = task.priority;
        document.getElementById('e-status').value = task.status;
        
        this.openModal('edit-task-modal');
    },

    showSkeleton() {
        const board = document.getElementById('board');
        board.innerHTML = [1,2,3].map(() => `
            <div class="column">
                <div class="column-header">
                    <div class="skeleton" style="width:80px; height:20px;"></div>
                </div>
                <div class="column-body">
                    <div class="skeleton" style="width:100%; height:100px; border-radius:8px;"></div>
                    <div class="skeleton" style="width:100%; height:80px; border-radius:8px;"></div>
                </div>
            </div>
        `).join('');
    }
};

/**
 * 🖱️ DRAG AND DROP LOGIC
 */
const DragDrop = {
    draggedItem: null,

    handleDragStart(e) {
        this.draggedItem = this;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this.id);
        setTimeout(() => this.classList.add('dragging'), 0);
    },

    handleDragEnd(e) {
        this.classList.remove('dragging');
        document.querySelectorAll('.column').forEach(col => col.classList.remove('drag-over'));
        this.draggedItem = null;
    },

    handleDragOver(e) {
        e.preventDefault(); // Necessary to allow dropping
        const column = e.currentTarget;
        column.classList.add('drag-over');
    },

    handleDragLeave(e) {
        e.currentTarget.classList.remove('drag-over');
    },

    async handleDrop(e) {
        e.preventDefault();
        const column = e.currentTarget;
        column.classList.remove('drag-over');
        
        const taskId = e.dataTransfer.getData('text/plain');
        const newStatus = column.getAttribute('data-status');

        if (taskId && newStatus) {
            await app.updateTaskStatus(taskId, newStatus);
        }
    }
};

/**
 * 🚀 APP CONTROLLER
 */
const App = {
    async init() {
        // Event Listeners for Forms
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const pass = document.getElementById('login-password').value;
            Auth.login(email, pass);
        });

        document.getElementById('create-task-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const task = {
                title: document.getElementById('t-title').value,
                description: document.getElementById('t-desc').value,
                priority: document.getElementById('t-priority').value,
                status: document.getElementById('t-status').value
            };
            
            try {
                ui.toggleLoading(true);
                await api.createTask(task);
                ui.closeModal('create-task-modal');
                e.target.reset();
                ui.toast('Task created successfully');
                this.loadDashboard();
            } catch(err) {
                ui.toast('Error creating task', 'error');
            } finally {
                ui.toggleLoading(false);
            }
        });

        document.getElementById('edit-task-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('e-id').value;
            const updates = {
                title: document.getElementById('e-title').value,
                description: document.getElementById('e-desc').value,
                priority: document.getElementById('e-priority').value,
                status: document.getElementById('e-status').value
            };

            try {
                ui.toggleLoading(true);
                await api.updateTask(id, updates);
                ui.closeModal('edit-task-modal');
                ui.toast('Task updated');
                this.loadDashboard();
            } catch(err) {
                ui.toast('Error updating task', 'error');
            } finally {
                ui.toggleLoading(false);
            }
        });

        Auth.init();
    },

    async resetData() {
        if(confirm('This will delete all your tasks and reset the login to the default user. Continue?')) {
            await api.forceReset();
            ui.toast('Data Reset. Please login again.', 'success');
            Auth.logout();
        }
    },

    navigate(viewName) {
        // Hide all views
        document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
        
        if (viewName === 'auth') {
            document.getElementById('auth-view').classList.add('active');
        } else if (viewName === 'dashboard') {
            document.getElementById('dashboard-view').classList.add('active');
            this.loadDashboard();
            document.getElementById('user-avatar').innerText = Auth.user.name.substring(0,2).toUpperCase();
        } else if (viewName === 'team') {
            document.getElementById('team-view').classList.add('active');
            this.loadTeam();
        }
    },

    async loadDashboard() {
        UI.showSkeleton();
        const tasks = await api.getTasks();
        UI.renderBoard(tasks);
    },

    async loadTeam() {
        const members = await api.getTeam();
        UI.renderTeam(members);
    },

    async updateTaskStatus(id, status) {
        try {
            await api.updateTask(id, { status });
            // Optimistic UI update not implemented to rely on DB truth
            // Just reload
            this.loadDashboard(); 
        } catch(e) {
            ui.toast('Failed to update status', 'error');
        }
    },

    async deleteTask(id) {
        if(!confirm('Are you sure you want to delete this task?')) return;
        try {
            await api.deleteTask(id);
            ui.toast('Task deleted');
            this.loadDashboard();
        } catch(e) {
            ui.toast('Error deleting task', 'error');
        }
    }
};

// Global accessors for inline HTML events
window.app = App;
window.ui = UI;
window.auth = Auth;
window.DragDrop = DragDrop;

// Start the app
App.init();