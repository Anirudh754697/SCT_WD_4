/* ==========================================================================
   FUTURISTIC NEON TO-DO WEB APPLICATION - APPLICATION CORE ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    let tasks = [];
    let activeFilter = 'all';
    let searchQuery = '';
    let sortOption = 'dueDateAsc';
    let isNotificationEnabled = false;
    let notifiedTasks = new Set(); // Keep track of tasks already notified to avoid repeating alerts

    // Default sample tasks if local storage is empty
    const defaultTasks = [
        {
            id: 'sample-1',
            text: 'Execute Task 04 implementation review',
            completed: false,
            dueDate: getRelativeDateString(0), // Today
            dueTime: '18:00',
            priority: 'high',
            category: 'Work',
            createdAt: Date.now() - 3600000 * 2, // 2 hours ago
            order: 0
        },
        {
            id: 'sample-2',
            text: 'Synchronize local memory core & backup database',
            completed: false,
            dueDate: getRelativeDateString(1), // Tomorrow
            dueTime: '12:00',
            priority: 'medium',
            category: 'Wellness',
            createdAt: Date.now() - 3600000 * 1, // 1 hour ago
            order: 1
        },
        {
            id: 'sample-3',
            text: 'Acquire high-tech structural materials',
            completed: true,
            dueDate: getRelativeDateString(5), // 5 days later
            dueTime: '10:00',
            priority: 'low',
            category: 'Shopping',
            createdAt: Date.now() - 3600000 * 5, // 5 hours ago
            order: 2
        }
    ];

    // --- DOM Elements ---
    const canvas = document.getElementById('particle-canvas');
    const taskForm = document.getElementById('task-form');
    const taskTextInput = document.getElementById('task-text-input');
    const taskDueDate = document.getElementById('task-due-date');
    const taskDueTime = document.getElementById('task-due-time');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const sortSelect = document.getElementById('sort-select');
    const themeSwitchBtn = document.getElementById('theme-switch-btn');
    const themeText = document.getElementById('theme-text');
    const exportCsvBtn = document.getElementById('export-csv-btn');
    const notificationToggle = document.getElementById('notification-toggle');
    const bellIcon = document.getElementById('bell-icon');
    const toastContainer = document.getElementById('toast-container');

    // Dashboard Stats Counters
    const statTotal = document.getElementById('stat-total');
    const statPending = document.getElementById('stat-pending');
    const statCompleted = document.getElementById('stat-completed');
    const statPercentage = document.getElementById('stat-percentage');
    const progressRingBar = document.getElementById('progress-ring-bar');

    // Modal Elements
    const editModal = document.getElementById('edit-modal');
    const editTaskForm = document.getElementById('edit-task-form');
    const editTaskId = document.getElementById('edit-task-id');
    const editTaskText = document.getElementById('edit-task-text');
    const editTaskDueDate = document.getElementById('edit-task-due-date');
    const editTaskDueTime = document.getElementById('edit-task-due-time');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');

    // --- Initial Setup & Data Loading ---
    initApp();

    function initApp() {
        // Init Date Pickers default values (set to today's date & current time + 2 hours)
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        
        taskDueDate.min = `${yyyy}-${mm}-${dd}`;
        taskDueDate.value = `${yyyy}-${mm}-${dd}`;
        
        // Default time: next hour
        const nextHour = new Date(today.getTime() + 3600000);
        const hh = String(nextHour.getHours()).padStart(2, '0');
        taskDueTime.value = `${hh}:00`;

        // Load theme
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            themeText.textContent = 'Light Mode';
            themeSwitchBtn.querySelector('.sun-icon').style.display = 'none';
            themeSwitchBtn.querySelector('.moon-icon').style.display = 'block';
        }

        // Load tasks
        const storedTasks = localStorage.getItem('tasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        } else {
            tasks = [...defaultTasks];
            saveTasks();
        }

        // Load Notifications permission preference
        const notifPref = localStorage.getItem('notifications_enabled');
        if (notifPref === 'true') {
            enableNotifications();
        }

        // Render everything
        renderTasks();
        updateDashboard();
        initParticles();

        // Start real-time loops
        setInterval(updateCountdownBadges, 1000);
        setInterval(checkTaskReminders, 10000); // Check for reminders every 10 seconds
    }

    // --- Interactive Canvas Background Particles ---
    function initParticles() {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let particles = [];
        let mouse = { x: null, y: null, radius: 120 };

        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        // Mouse Move interactions
        window.addEventListener('mousemove', (e) => {
            mouse.x = e.x;
            mouse.y = e.y;
        });

        window.addEventListener('mouseleave', () => {
            mouse.x = null;
            mouse.y = null;
        });

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 2 + 0.5;
                this.speedX = Math.random() * 0.4 - 0.2;
                this.speedY = Math.random() * 0.4 - 0.2;
                this.baseOpacity = Math.random() * 0.4 + 0.1;
                this.color = getThemeColorProperty();
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;

                // Bounce off edges
                if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
                if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;

                // Mouse push interaction
                if (mouse.x != null && mouse.y != null) {
                    let dx = mouse.x - this.x;
                    let dy = mouse.y - this.y;
                    let distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance < mouse.radius) {
                        let force = (mouse.radius - distance) / mouse.radius;
                        let directionX = (dx / distance) * force * 1.5;
                        let directionY = (dy / distance) * force * 1.5;
                        
                        this.x -= directionX;
                        this.y -= directionY;
                    }
                }
            }

            draw() {
                ctx.fillStyle = this.color;
                ctx.globalAlpha = this.baseOpacity;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function getThemeColorProperty() {
            const isLight = document.body.classList.contains('light-theme');
            return isLight ? '#0284c7' : '#00f2fe';
        }

        // Re-assign colors on theme toggle
        themeSwitchBtn.addEventListener('click', () => {
            setTimeout(() => {
                const newColor = getThemeColorProperty();
                particles.forEach(p => p.color = newColor);
            }, 50);
        });

        // Generate particle collection
        const count = Math.min(Math.floor((canvas.width * canvas.height) / 15000), 100);
        for (let i = 0; i < count; i++) {
            particles.push(new Particle());
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => {
                p.update();
                p.draw();
            });
            requestAnimationFrame(animate);
        }
        animate();
    }

    // --- Task Database Synchronization ---
    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    // --- Add Task Functionality ---
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Extract Form Values
        const text = taskTextInput.value.trim();
        const dateVal = taskDueDate.value;
        const timeVal = taskDueTime.value;
        
        const priorityEl = document.querySelector('input[name="task-priority"]:checked');
        const priority = priorityEl ? priorityEl.value : 'low';
        
        const categoryEl = document.querySelector('input[name="task-category"]:checked');
        const category = categoryEl ? categoryEl.value : 'Work';

        // Validation Validation Checks
        let isValid = true;
        if (!text) {
            setError('task-text', true);
            isValid = false;
        } else {
            setError('task-text', false);
        }

        if (!dateVal) {
            setError('task-date', true);
            isValid = false;
        } else {
            setError('task-date', false);
        }

        if (!timeVal) {
            setError('task-time', true);
            isValid = false;
        } else {
            setError('task-time', false);
        }

        if (!isValid) return;

        // Build new Task Object
        const newTask = {
            id: 'task-' + Date.now() + Math.random().toString(36).substr(2, 4),
            text: text,
            completed: false,
            dueDate: dateVal,
            dueTime: timeVal,
            priority: priority,
            category: category,
            createdAt: Date.now(),
            order: tasks.length
        };

        // Push, save, update views
        tasks.push(newTask);
        saveTasks();
        
        // Render UI with slide-in animation for the new item
        renderTasks(newTask.id);
        updateDashboard();
        
        // Play success synthesizer note & trigger toast alert
        playSynthesizedTone('success');
        showToast('Success', `Task directive "${newTask.text}" initialized.`, 'success');

        // Reset inputs
        taskTextInput.value = '';
        taskForm.querySelector('input[value="low"]').checked = true;
        taskForm.querySelector('input[value="Work"]').checked = true;
    });

    // Handle Form Error states UI
    function setError(elementId, hasError) {
        const group = document.getElementById(`${elementId}-error`).parentElement;
        if (hasError) {
            group.classList.add('invalid');
        } else {
            group.classList.remove('invalid');
        }
    }

    // --- Task Rendering Pipeline ---
    function renderTasks(newlyCreatedId = null) {
        taskList.innerHTML = '';

        // Get processed array (Filtered, searched, and sorted)
        const processedTasks = getProcessedTasks();

        if (processedTasks.length === 0) {
            emptyState.style.display = 'flex';
            taskList.style.display = 'none';
            return;
        } else {
            emptyState.style.display = 'none';
            taskList.style.display = 'flex';
        }

        // Render each task card
        processedTasks.forEach(task => {
            const isNew = task.id === newlyCreatedId;
            const li = createTaskDOMElement(task, isNew);
            taskList.appendChild(li);
        });

        // Setup Drag-and-drop listeners
        setupDragAndDrop();
    }

    // Fetch processed task array applying active states
    function getProcessedTasks() {
        const now = Date.now();
        let filtered = [...tasks];

        // 1. Apply Filtering Options
        if (activeFilter === 'active') {
            filtered = filtered.filter(t => !t.completed);
        } else if (activeFilter === 'completed') {
            filtered = filtered.filter(t => t.completed);
        } else if (activeFilter === 'overdue') {
            filtered = filtered.filter(t => {
                const dueTimestamp = new Date(`${t.dueDate}T${t.dueTime}`).getTime();
                return !t.completed && dueTimestamp < now;
            });
        }

        // 2. Apply Realtime Search Queries
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(t => 
                t.text.toLowerCase().includes(query) || 
                t.category.toLowerCase().includes(query)
            );
        }

        // 3. Apply Sorting
        filtered.sort((a, b) => {
            if (sortOption === 'dueDateAsc') {
                const timeA = new Date(`${a.dueDate}T${a.dueTime}`).getTime();
                const timeB = new Date(`${b.dueDate}T${b.dueTime}`).getTime();
                return timeA - timeB;
            }
            if (sortOption === 'dueDateDesc') {
                const timeA = new Date(`${a.dueDate}T${a.dueTime}`).getTime();
                const timeB = new Date(`${b.dueDate}T${b.dueTime}`).getTime();
                return timeB - timeA;
            }
            if (sortOption === 'priorityHigh') {
                return getPriorityValue(b.priority) - getPriorityValue(a.priority);
            }
            if (sortOption === 'priorityLow') {
                return getPriorityValue(a.priority) - getPriorityValue(b.priority);
            }
            if (sortOption === 'createdNewest') {
                return b.createdAt - a.createdAt;
            }
            if (sortOption === 'createdOldest') {
                return a.createdAt - b.createdAt;
            }
            // Fallback default sorting order if reordered manually
            return a.order - b.order;
        });

        return filtered;
    }

    function getPriorityValue(priority) {
        switch (priority) {
            case 'high': return 3;
            case 'medium': return 2;
            case 'low': return 1;
            default: return 0;
        }
    }

    // Create the detailed HTML representation for a single task element
    function createTaskDOMElement(task, isNew) {
        const li = document.createElement('li');
        li.className = `task-item priority-${task.priority} ${task.completed ? 'completed' : ''}`;
        li.setAttribute('draggable', 'true');
        li.setAttribute('data-id', task.id);
        
        if (isNew) {
            li.classList.add('task-item-enter');
            // Remove the entrance animation class after running it
            li.addEventListener('animationend', () => {
                li.classList.remove('task-item-enter');
            }, { once: true });
        }

        // Custom Category Tag styling SVGs
        const categoryIcon = getCategorySVG(task.category);
        
        // Check overdue state
        const dueTimestamp = new Date(`${task.dueDate}T${task.dueTime}`).getTime();
        const isOverdue = !task.completed && dueTimestamp < Date.now();
        if (isOverdue) {
            li.classList.add('overdue');
        }

        // HTML internal string injection
        li.innerHTML = `
            <!-- Drag Handle Grip -->
            <div class="task-drag-handle" title="Drag to reorder" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="9" cy="5" r="1"></circle>
                    <circle cx="9" cy="12" r="1"></circle>
                    <circle cx="9" cy="19" r="1"></circle>
                    <circle cx="15" cy="5" r="1"></circle>
                    <circle cx="15" cy="12" r="1"></circle>
                    <circle cx="15" cy="19" r="1"></circle>
                </svg>
            </div>
            
            <!-- Custom Checkbox -->
            <label class="task-checkbox-wrapper">
                <input type="checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}" class="complete-checkbox">
                <span class="custom-checkbox">
                    <svg class="checkbox-tick" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </span>
            </label>

            <!-- Details Panel -->
            <div class="task-details">
                <span class="task-text">${escapeHTML(task.text)}</span>
                <div class="task-meta">
                    <span class="tag-category">
                        ${categoryIcon}
                        <span>${task.category}</span>
                    </span>
                    <span class="tag-countdown" data-due="${task.dueDate}T${task.dueTime}">
                        <!-- Countdown text calculated dynamically by interval -->
                    </span>
                </div>
            </div>

            <!-- Actions Panel -->
            <div class="task-actions">
                <button class="btn-task-action btn-edit" data-id="${task.id}" aria-label="Edit task directive">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 20h9"></path>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                    </svg>
                </button>
                <button class="btn-task-action btn-delete" data-id="${task.id}" aria-label="Delete task directive">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>
        `;

        // Attach DOM Events to specific action triggers
        
        // Complete/Incomplete check action
        const checkbox = li.querySelector('.complete-checkbox');
        checkbox.addEventListener('change', (e) => {
            toggleTaskComplete(task.id, e.target.checked);
        });

        // Edit button click action
        const editBtn = li.querySelector('.btn-edit');
        editBtn.addEventListener('click', () => {
            openEditModal(task);
        });

        // Delete button click action
        const deleteBtn = li.querySelector('.btn-delete');
        deleteBtn.addEventListener('click', () => {
            triggerTaskDeletion(task.id, li);
        });

        // Calculate and set initial countdown text
        updateItemCountdown(li.querySelector('.tag-countdown'), task.completed);

        return li;
    }

    // Toggle Task Completed Status
    function toggleTaskComplete(id, isChecked) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = isChecked;
            saveTasks();
            updateDashboard();
            
            // Re-render task item with a small delay so check animation completes
            setTimeout(() => {
                renderTasks();
            }, 300);

            // Audio & visual feedback on check complete
            if (isChecked) {
                playSynthesizedTone('success');
                showToast('Directive Complete', `Task objective "${task.text}" solved.`, 'success');
            } else {
                playSynthesizedTone('info');
                showToast('Directive Restored', `Task objective "${task.text}" returned to pending queue.`, 'info');
            }
        }
    }

    // Slide-out and Delete Task
    function triggerTaskDeletion(id, element) {
        element.classList.add('task-item-exit');
        
        element.addEventListener('animationend', () => {
            // Remove from array database
            tasks = tasks.filter(t => t.id !== id);
            
            // Re-arrange orders
            tasks.forEach((t, index) => {
                t.order = index;
            });
            
            saveTasks();
            renderTasks();
            updateDashboard();
            playSynthesizedTone('overdue');
            showToast('Directive Deleted', 'Task directive discarded from memory.', 'alert');
        }, { once: true });
    }

    // --- Realtime Countdown Badge Loop ---
    function updateCountdownBadges() {
        const badges = document.querySelectorAll('.tag-countdown');
        badges.forEach(badge => {
            // Find parent element to check if completed
            const isCompleted = badge.closest('.task-item').classList.contains('completed');
            updateItemCountdown(badge, isCompleted);
        });
    }

    function updateItemCountdown(badge, isCompleted) {
        const dueString = badge.getAttribute('data-due');
        if (!dueString) return;

        const dueTimestamp = new Date(dueString).getTime();
        const now = Date.now();
        const difference = dueTimestamp - now;

        // Reset badge classes first
        badge.className = 'tag-countdown';

        if (isCompleted) {
            badge.classList.add('countdown-normal');
            badge.innerHTML = `
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>Finished</span>
            `;
            return;
        }

        // Dynamic badge text and color shifts
        const clockIcon = `
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
        `;

        if (difference <= 0) {
            badge.classList.add('countdown-overdue');
            badge.innerHTML = `
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>OVERDUE!</span>
            `;
            // Add overdue class to parent
            badge.closest('.task-item').classList.add('overdue');
        } else {
            // Remove overdue class from parent just in case
            badge.closest('.task-item').classList.remove('overdue');

            const diffMins = Math.floor(difference / 60000);
            const diffHours = Math.floor(diffMins / 60);
            const diffDays = Math.floor(diffHours / 24);

            if (diffDays > 0) {
                // High time window
                badge.classList.add('countdown-normal');
                badge.innerHTML = `${clockIcon} <span>In ${diffDays}d ${diffHours % 24}h</span>`;
            } else if (diffHours > 0) {
                // Warning threshold starts
                if (diffHours < 3) {
                    badge.classList.add('countdown-warning');
                } else {
                    badge.classList.add('countdown-normal');
                }
                badge.innerHTML = `${clockIcon} <span>In ${diffHours}h ${diffMins % 60}m</span>`;
            } else {
                // Very close: flashing warning alert badge
                badge.classList.add('countdown-warning');
                badge.innerHTML = `${clockIcon} <span>In ${diffMins}m!</span>`;
            }
        }
    }

    // --- Task Reminder Engine ---
    function checkTaskReminders() {
        const now = Date.now();
        tasks.forEach(task => {
            if (task.completed) return;

            const dueTimestamp = new Date(`${task.dueDate}T${task.dueTime}`).getTime();
            const timeRemaining = dueTimestamp - now;
            
            // 1. Ten Minute Warning Trigger
            if (timeRemaining > 0 && timeRemaining <= 600000) { // 10 minutes (600,000ms)
                const alertKey = `${task.id}-10m`;
                if (!notifiedTasks.has(alertKey)) {
                    notifiedTasks.add(alertKey);
                    
                    // Trigger sound chime & alerts
                    playSynthesizedTone('info');
                    showToast('Directive Reminder', `"${task.text}" due in ${Math.round(timeRemaining / 60000)} minutes!`, 'alert');
                    
                    if (isNotificationEnabled) {
                        new Notification('Upcoming Task Deadline', {
                            body: `"${task.text}" is due soon.`,
                            icon: 'favicon.ico'
                        });
                    }
                }
            }

            // 2. Overdue Warning Trigger
            if (timeRemaining <= 0) {
                const overdueKey = `${task.id}-overdue`;
                if (!notifiedTasks.has(overdueKey)) {
                    notifiedTasks.add(overdueKey);
                    
                    // Trigger sound chime & overdue alerts
                    playSynthesizedTone('overdue');
                    showToast('Directive Overdue', `"${task.text}" has passed its scheduled due time!`, 'overdue');
                    
                    if (isNotificationEnabled) {
                        new Notification('Task Directive Overdue!', {
                            body: `"${task.text}" is now overdue.`,
                            icon: 'favicon.ico'
                        });
                    }
                }
            }
        });
    }

    // --- Dashboard Recalculation & Animations ---
    function updateDashboard() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        // Animate counter values
        animateStatCounter(statTotal, total);
        animateStatCounter(statPending, pending);
        animateStatCounter(statCompleted, completed);
        animateStatCounter(statPercentage, percentage, '%');

        // Animate Circular Progress Ring Bar
        // SVG circle circumference radius = 28. Circumference = 2 * PI * r = 175.93
        const circumference = 175.93;
        const offset = circumference - (percentage / 100) * circumference;
        progressRingBar.style.strokeDashoffset = offset;
    }

    // Animate stats numbers counting up to their target value
    function animateStatCounter(element, targetValue, suffix = '') {
        const currentValue = parseInt(element.textContent) || 0;
        if (currentValue === targetValue) return;

        const duration = 800; // ms
        const startTime = performance.now();

        function updateNumber(nowTime) {
            const elapsed = nowTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Ease out cubic multiplier
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const nextValue = Math.floor(currentValue + (targetValue - currentValue) * easeProgress);
            
            element.textContent = nextValue + suffix;

            if (progress < 1) {
                requestAnimationFrame(updateNumber);
            } else {
                element.textContent = targetValue + suffix;
            }
        }

        requestAnimationFrame(updateNumber);
    }

    // --- Edit Task Modal Actions ---
    function openEditModal(task) {
        editTaskId.value = task.id;
        editTaskText.value = task.text;
        editTaskDueDate.value = task.dueDate;
        editTaskDueTime.value = task.dueTime;
        
        // Select matching Category radio button
        const categoryRadio = editTaskForm.querySelector(`input[name="edit-task-category"][value="${task.category}"]`);
        if (categoryRadio) categoryRadio.checked = true;

        // Select matching Priority radio button
        const priorityRadio = editTaskForm.querySelector(`input[name="edit-task-priority"][value="${task.priority}"]`);
        if (priorityRadio) priorityRadio.checked = true;

        // Remove previous error classes
        editTaskForm.querySelectorAll('.input-group').forEach(group => group.classList.remove('invalid'));

        // Open Dialog view
        editModal.classList.add('active');
        editModal.setAttribute('aria-hidden', 'false');
        editTaskText.focus();
    }

    function closeEditModal() {
        editModal.classList.remove('active');
        editModal.setAttribute('aria-hidden', 'true');
    }

    // Edit modal form submission
    editTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const id = editTaskId.value;
        const text = editTaskText.value.trim();
        const dateVal = editTaskDueDate.value;
        const timeVal = editTaskDueTime.value;
        
        const priorityEl = document.querySelector('input[name="edit-task-priority"]:checked');
        const priority = priorityEl ? priorityEl.value : 'low';
        
        const categoryEl = document.querySelector('input[name="edit-task-category"]:checked');
        const category = categoryEl ? categoryEl.value : 'Work';

        // Validation Validation Checks
        let isValid = true;
        if (!text) {
            setError('edit-text', true);
            isValid = false;
        } else {
            setError('edit-text', false);
        }

        if (!dateVal) {
            setError('edit-date', true);
            isValid = false;
        } else {
            setError('edit-date', false);
        }

        if (!timeVal) {
            setError('edit-time', true);
            isValid = false;
        } else {
            setError('edit-time', false);
        }

        if (!isValid) return;

        // Update task element properties
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.text = text;
            task.dueDate = dateVal;
            task.dueTime = timeVal;
            task.priority = priority;
            task.category = category;
            
            saveTasks();
            renderTasks();
            updateDashboard();
            closeEditModal();
            playSynthesizedTone('success');
            showToast('Changes Saved', `Task directive updated successfully.`, 'success');
        }
    });

    cancelEditBtn.addEventListener('click', closeEditModal);
    closeModalBtn.addEventListener('click', closeEditModal);
    
    // Close modal on background clicks
    window.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });

    // --- HTML5 Drag-and-drop Reordering ---
    function setupDragAndDrop() {
        const items = taskList.querySelectorAll('.task-item');
        
        items.forEach(item => {
            // Drag Start
            item.addEventListener('dragstart', (e) => {
                // Drag start event
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', item.getAttribute('data-id'));
            });

            // Drag End
            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                
                // Re-calculate the indices in the actual DOM and save states
                const domItems = taskList.querySelectorAll('.task-item');
                const newOrderedTasks = [];
                
                domItems.forEach((domItem, index) => {
                    const id = domItem.getAttribute('data-id');
                    const task = tasks.find(t => t.id === id);
                    if (task) {
                        task.order = index;
                        newOrderedTasks.push(task);
                    }
                });

                // Re-align sorting selector if manual drag reordering occurs
                sortOption = 'manual';
                sortSelect.value = 'createdNewest'; // Reset visual select value or custom option

                // Replace master task array orders
                saveTasks();
                updateDashboard();
            });

            // Drag Over
            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                
                const draggingItem = taskList.querySelector('.dragging');
                if (!draggingItem || draggingItem === item) return;

                // Determine insert point position
                const rect = item.getBoundingClientRect();
                const next = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
                
                taskList.insertBefore(draggingItem, next ? item.nextSibling : item);
            });
        });
    }

    // --- Search & Filter Listeners ---
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        renderTasks();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderTasks();
        searchInput.focus();
    });

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Toggles active state class
            filterTabs.forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');

            // Apply filter value
            activeFilter = tab.getAttribute('data-filter');
            renderTasks();
        });
    });

    sortSelect.addEventListener('change', (e) => {
        sortOption = e.target.value;
        renderTasks();
    });

    // --- Theme Switcher (Dark/Light Mode) ---
    themeSwitchBtn.addEventListener('click', () => {
        const body = document.body;
        body.classList.add('theme-switching'); // Temporary class for transitioning animation
        
        const isLight = body.classList.toggle('light-theme');
        
        if (isLight) {
            themeText.textContent = 'Light Mode';
            themeSwitchBtn.querySelector('.sun-icon').style.display = 'none';
            themeSwitchBtn.querySelector('.moon-icon').style.display = 'block';
            localStorage.setItem('theme', 'light');
        } else {
            themeText.textContent = 'Dark Mode';
            themeSwitchBtn.querySelector('.sun-icon').style.display = 'block';
            themeSwitchBtn.querySelector('.moon-icon').style.display = 'none';
            localStorage.setItem('theme', 'dark');
        }

        // Clean up transition class
        setTimeout(() => {
            body.classList.remove('theme-switching');
        }, 500);

        playSynthesizedTone('info');
    });

    // --- Export Tasks to CSV ---
    exportCsvBtn.addEventListener('click', () => {
        if (tasks.length === 0) {
            showToast('Export Cancelled', 'No task directives stored in memory database.', 'alert');
            return;
        }

        // Headers
        let csvContent = 'ID,Directive,Category,Priority,Completed,Due Date,Due Time,Created At\n';

        // Tasks items rows
        tasks.forEach(t => {
            // Escape values containing commas or quotes
            const escapedText = `"${t.text.replace(/"/g, '""')}"`;
            const row = `${t.id},${escapedText},${t.category},${t.priority},${t.completed},${t.dueDate},${t.dueTime},${new Date(t.createdAt).toISOString()}\n`;
            csvContent += row;
        });

        // Trigger CSV File Download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `TaskCraft_Directives_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        playSynthesizedTone('success');
        showToast('Export Success', 'Tasks dataset compiled and downloaded.', 'success');
    });

    // --- Browser Notifications API Toggle ---
    notificationToggle.addEventListener('click', () => {
        if (isNotificationEnabled) {
            disableNotifications();
            showToast('Reminders Off', 'Browser alert reminders disabled.', 'info');
        } else {
            // Request permission
            if (!('Notification' in window)) {
                showToast('Feature Denied', 'Notifications not supported by this browser.', 'alert');
                return;
            }

            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    enableNotifications();
                    showToast('Reminders On', 'Browser deadline alerts activated.', 'success');
                    playSynthesizedTone('success');
                } else {
                    showToast('Permission Denied', 'Notifications permissions blocked by browser.', 'alert');
                }
            });
        }
    });

    function enableNotifications() {
        isNotificationEnabled = true;
        notificationToggle.classList.add('active');
        bellIcon.classList.add('bell-ringing');
        localStorage.setItem('notifications_enabled', 'true');
    }

    function disableNotifications() {
        isNotificationEnabled = false;
        notificationToggle.classList.remove('active');
        bellIcon.classList.remove('bell-ringing');
        localStorage.setItem('notifications_enabled', 'false');
    }

    // --- Web Audio Synthesizer Engine ---
    // Generates customizable high-tech sound alerts dynamically with zero external dependencies!
    function playSynthesizedTone(type) {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            
            const audioCtx = new AudioContextClass();
            
            if (type === 'success') {
                // Cyber theme chime: Two pleasant high-pitch ascending tones
                playTone(audioCtx, 587.33, 0.08, 0.1); // D5
                setTimeout(() => {
                    playTone(audioCtx, 880, 0.14, 0.12); // A5
                }, 90);
            } else if (type === 'overdue') {
                // Warning theme beep: Low frequency warning buzz
                playTone(audioCtx, 220, 0.12, 0.15, 'sawtooth');
                setTimeout(() => {
                    playTone(audioCtx, 180, 0.18, 0.15, 'sawtooth');
                }, 130);
            } else if (type === 'info') {
                // Pleasant neutral button chime
                playTone(audioCtx, 440, 0.1, 0.08); // A4
            }
        } catch (error) {
            console.warn('Audio Context interaction prevented or unsupported.', error);
        }
    }

    function playTone(ctx, freq, duration, volume, type = 'sine') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        // Exponential volume decay for clean release tail
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start();
        osc.stop(ctx.currentTime + duration);
    }

    // --- Custom Toast Widget pop-ups ---
    function showToast(title, message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        // Define icons based on type
        let iconSVG = '';
        if (type === 'success') {
            iconSVG = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;
        } else if (type === 'overdue') {
            iconSVG = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            `;
        } else if (type === 'alert') {
            iconSVG = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            `;
        } else {
            // Info info circle
            iconSVG = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
            `;
        }

        toast.innerHTML = `
            <div class="toast-icon-wrapper">
                ${iconSVG}
            </div>
            <div class="toast-body">
                <div class="toast-title">${title}</div>
                <div class="toast-desc">${message}</div>
            </div>
            <button class="btn-close-toast" aria-label="Close toast">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        `;

        toastContainer.appendChild(toast);

        // Slide-in animation hook
        setTimeout(() => {
            toast.classList.add('active');
        }, 10);

        // Auto remove toast after 4.5 seconds
        const autoRemoveTimeout = setTimeout(() => {
            removeToast(toast);
        }, 4500);

        // Close button action
        toast.querySelector('.btn-close-toast').addEventListener('click', () => {
            clearTimeout(autoRemoveTimeout);
            removeToast(toast);
        });
    }

    function removeToast(toast) {
        toast.classList.remove('active');
        // Wait for slide-out transition
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }

    // --- Utility Helper Functions ---
    
    // Create Date offset strings
    function getRelativeDateString(daysOffset) {
        const target = new Date();
        target.setDate(target.getDate() + daysOffset);
        
        const yyyy = target.getFullYear();
        const mm = String(target.getMonth() + 1).padStart(2, '0');
        const dd = String(target.getDate()).padStart(2, '0');
        
        return `${yyyy}-${mm}-${dd}`;
    }

    // Escape special HTML elements to avoid XSS issues
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    // Load category SVGs inline
    function getCategorySVG(category) {
        switch (category) {
            case 'Work':
                return `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                    </svg>
                `;
            case 'Personal':
                return `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                `;
            case 'Shopping':
                return `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                `;
            case 'Wellness':
                return `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                `;
            case 'Ideas':
                return `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 18h6"></path>
                        <path d="M10 22h4"></path>
                        <path d="M15.09 14c.18-.33.3-.68.37-1.04.22-1.11-.1-2.24-.87-3.01A5.002 5.002 0 0 0 7.04 12c.07.36.19.71.37 1.04C8.42 14.88 9 16.3 9 18h6c0-1.7.58-3.12 1.09-4z"></path>
                    </svg>
                `;
            default:
                return `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="8" x2="18" y2="18"></line>
                        <line x1="12" y1="8" x2="12" y2="18"></line>
                        <line x1="6" y1="8" x2="6" y2="18"></line>
                        <line x1="3" y1="4" x2="21" y2="4"></line>
                    </svg>
                `;
        }
    }
});
