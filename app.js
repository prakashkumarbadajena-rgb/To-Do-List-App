/**
 * Taskflow — app.js
 * Modern To-Do App — all logic & DOM interactions
 */

'use strict';

// ── Constants ────────────────────────────────────────────────
const STORAGE_KEY = 'taskflow_tasks_v3';

// ── State ────────────────────────────────────────────────────
let tasks  = loadTasks();
let filter = 'all';

// ── DOM refs ─────────────────────────────────────────────────
const taskInput      = document.getElementById('taskInput');
const prioritySelect = document.getElementById('prioritySelect');
const addBtn         = document.getElementById('addBtn');
const taskList       = document.getElementById('taskList');
const filterBar      = document.querySelector('.filter-bar');
const dateBadge      = document.getElementById('dateBadge');
const totalCount     = document.getElementById('totalCount');
const doneCount      = document.getElementById('doneCount');
const pendingCount   = document.getElementById('pendingCount');
const progressPct    = document.getElementById('progressPct');
const progressFill   = document.getElementById('progressFill');
const progressBar    = document.getElementById('progressBar');
const sectionLabel   = document.getElementById('sectionLabel');

// ── Storage ──────────────────────────────────────────────────

/**
 * Load tasks from localStorage.
 * @returns {Array} array of task objects
 */
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

/**
 * Persist tasks to localStorage.
 */
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ── Utility ──────────────────────────────────────────────────

/**
 * Safely escape HTML to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generate a unique ID string.
 * @returns {string}
 */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * Format a timestamp as a relative time string.
 * @param {number} ts - Unix timestamp in ms
 * @returns {string}
 */
function formatTime(ts) {
  const diffMs = Date.now() - ts;
  if (diffMs < 60_000)        return 'just now';
  if (diffMs < 3_600_000)     return `${Math.floor(diffMs / 60_000)}m ago`;
  if (diffMs < 86_400_000)    return `${Math.floor(diffMs / 3_600_000)}h ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Set today's date in the header badge.
 */
function setDateBadge() {
  dateBadge.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric'
  });
}

// ── Filtering ────────────────────────────────────────────────

/**
 * Return tasks matching the current filter.
 * @returns {Array}
 */
function getFilteredTasks() {
  return tasks.filter(task => {
    switch (filter) {
      case 'active': return !task.done;
      case 'done':   return  task.done;
      case 'high':
      case 'medium':
      case 'low':    return task.priority === filter;
      default:       return true; // 'all'
    }
  });
}

// ── Stats & progress ─────────────────────────────────────────

/**
 * Update the stats pills and progress bar.
 */
function updateStats() {
  const total   = tasks.length;
  const done    = tasks.filter(t => t.done).length;
  const pending = total - done;
  const pct     = total === 0 ? 0 : Math.round((done / total) * 100);

  totalCount.textContent   = total;
  doneCount.textContent    = done;
  pendingCount.textContent = pending;
  progressPct.textContent  = pct + '%';
  progressFill.style.width = pct + '%';
  progressBar.setAttribute('aria-valuenow', pct);
}

// ── Build task item HTML ──────────────────────────────────────

/**
 * Build the inner HTML for a single task <li>.
 * @param {object} task
 * @returns {string}
 */
function buildTaskHTML(task) {
  return `
    <div class="checkbox${task.done ? ' checked' : ''}"
         data-action="toggle"
         data-id="${task.id}"
         role="checkbox"
         aria-checked="${task.done}"
         tabindex="0"
         aria-label="Mark as ${task.done ? 'incomplete' : 'complete'}">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="3"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    </div>

    <div class="task-body">
      <div class="task-text">${escHtml(task.text)}</div>
      <div class="task-meta">
        <span class="p-badge p-${task.priority}">${task.priority}</span>
        <span class="task-time">${formatTime(task.created)}</span>
      </div>
    </div>

    <div class="task-actions" role="group" aria-label="Task actions">
      <button class="icon-btn del"
              data-action="delete"
              data-id="${task.id}"
              aria-label="Delete task">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
          <path d="M10 11v6"/><path d="M14 11v6"/>
          <path d="M9 6V4h6v2"/>
        </svg>
      </button>
    </div>
  `;
}

// ── Empty state HTML ─────────────────────────────────────────

/**
 * Return the empty-state HTML for the current filter.
 * @returns {string}
 */
function buildEmptyHTML() {
  const messages = {
    active:  ["You're all caught up!", "Nothing left to action."],
    done:    ["No completed tasks yet", "Start checking things off!"],
    high:    ["No high priority tasks", "Add one above."],
    medium:  ["No medium priority tasks", "Add one above."],
    low:     ["No low priority tasks", "Add one above."],
    all:     ["No tasks yet", "Add something above to get started."],
  };

  const [heading, body] = messages[filter] ?? messages['all'];

  return `
    <li class="empty">
      <div class="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="1.5"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
        </svg>
      </div>
      <h3>${heading}</h3>
      <p>${body}</p>
    </li>
  `;
}

// ── Render ───────────────────────────────────────────────────

/**
 * Full re-render: clear list, render filtered tasks (or empty state).
 */
function render() {
  const filtered = getFilteredTasks();

  // Update section label
  const labels = {
    all:    'All tasks',
    active: 'Active tasks',
    done:   'Completed tasks',
    high:   'High priority',
    medium: 'Medium priority',
    low:    'Low priority',
  };
  sectionLabel.textContent = labels[filter] ?? 'Tasks';

  // Show "clear completed" button if there are done tasks
  renderClearButton();

  if (filtered.length === 0) {
    taskList.innerHTML = buildEmptyHTML();
    updateStats();
    return;
  }

  taskList.innerHTML = '';

  filtered.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item p-${task.priority}${task.done ? ' done' : ''}`;
    li.dataset.id = task.id;
    li.innerHTML = buildTaskHTML(task);
    taskList.appendChild(li);
  });

  updateStats();
}

// ── Clear completed button ────────────────────────────────────

function renderClearButton() {
  const existing = document.querySelector('.clear-btn-wrap');
  const hasDone  = tasks.some(t => t.done);

  if (!hasDone) {
    if (existing) existing.remove();
    return;
  }

  if (existing) return; // already present

  const wrap = document.createElement('div');
  wrap.className = 'clear-btn-wrap';
  wrap.innerHTML = `<button class="clear-btn" id="clearBtn">Clear completed</button>`;
  document.querySelector('.app').appendChild(wrap);

  document.getElementById('clearBtn').addEventListener('click', clearCompleted);
}

/**
 * Remove all completed tasks.
 */
function clearCompleted() {
  tasks = tasks.filter(t => !t.done);
  saveTasks();
  render();
}

// ── Add task ─────────────────────────────────────────────────

/**
 * Read input, validate, create task, and animate it in.
 */
function addTask() {
  const text = taskInput.value.trim();

  if (!text) {
    // Shake animation feedback
    taskInput.classList.remove('shake');
    void taskInput.offsetWidth; // reflow to restart animation
    taskInput.classList.add('shake');
    taskInput.addEventListener('animationend', () => taskInput.classList.remove('shake'), { once: true });
    taskInput.focus();
    return;
  }

  const task = {
    id:       uid(),
    text,
    priority: prioritySelect.value,
    done:     false,
    created:  Date.now(),
  };

  tasks.unshift(task);
  saveTasks();
  taskInput.value = '';
  taskInput.focus();

  // If filtered view wouldn't show this task, switch to 'all'
  const wouldShow =
    filter === 'all'     ||
    filter === 'active'  ||
    filter === task.priority;

  if (!wouldShow) {
    setFilter('all');
    return; // render already called by setFilter
  }

  render();

  // Trigger entry animation on the newly added element
  requestAnimationFrame(() => {
    const el = taskList.querySelector(`[data-id="${task.id}"]`);
    if (el) el.classList.add('adding');
  });
}

// ── Toggle task ──────────────────────────────────────────────

/**
 * Toggle done state of a task.
 * @param {string} id
 */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  render();
}

// ── Delete task ──────────────────────────────────────────────

/**
 * Animate out and remove a task.
 * @param {string} id
 */
function deleteTask(id) {
  const el = taskList.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.classList.add('removing');
    el.addEventListener('animationend', () => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
    }, { once: true });
  } else {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }
}

// ── Filter ───────────────────────────────────────────────────

/**
 * Set the active filter and update the UI.
 * @param {string} newFilter
 */
function setFilter(newFilter) {
  filter = newFilter;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

// ── Event listeners ──────────────────────────────────────────

// Add button click
addBtn.addEventListener('click', addTask);

// Enter key in input
taskInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

// Task list — delegated events (toggle + delete)
taskList.addEventListener('click', e => {
  const action = e.target.closest('[data-action]');
  if (!action) return;

  const id = action.dataset.id;
  if (action.dataset.action === 'toggle') toggleTask(id);
  if (action.dataset.action === 'delete') deleteTask(id);
});

// Keyboard accessibility on checkboxes
taskList.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    const action = e.target.closest('[data-action]');
    if (action) {
      e.preventDefault();
      action.click();
    }
  }
});

// Filter bar — delegated
filterBar.addEventListener('click', e => {
  const btn = e.target.closest('.filter-btn');
  if (btn) setFilter(btn.dataset.filter);
});

// ── Seed default data if empty ────────────────────────────────

function seedDefaultTasks() {
  if (tasks.length > 0) return;

  const defaults = [
    { text: 'Review design mockups with the team',  priority: 'high',   done: false },
    { text: 'Send project proposal to client',       priority: 'high',   done: true  },
    { text: 'Refactor authentication module',        priority: 'medium', done: false },
    { text: 'Write unit tests for API endpoints',    priority: 'medium', done: false },
    { text: 'Update project README',                 priority: 'low',    done: true  },
    { text: 'Read new documentation',                priority: 'low',    done: false },
  ];

  defaults.forEach((d, i) => {
    tasks.push({
      ...d,
      id:      uid(),
      created: Date.now() - i * 3_600_000,
    });
  });

  saveTasks();
}

// ── Init ─────────────────────────────────────────────────────

function init() {
  setDateBadge();
  seedDefaultTasks();
  render();
}

init();
