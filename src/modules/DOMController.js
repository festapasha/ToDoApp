import { format, parseISO } from 'date-fns';
import TodoController from './TodoController';
import icon from './icons';

const root = document.getElementById('app');

// The only piece of UI-only state (not persisted): which project is showing,
// and what's currently typed in the search box.
const state = {
  currentProjectId: null,
  searchQuery: '',
};

export function initApp() {
  TodoController.init();
  state.currentProjectId = TodoController.getDefaultProject().id;
  render();
  startDueSoonChecks();
}

/* ---------------------------------------------------------------- */
/* Full render - rebuilds sidebar + topbar + content. Used for      */
/* discrete actions (project switch, add/delete/complete a task).   */
/* ---------------------------------------------------------------- */

function render() {
  root.innerHTML = '';
  root.appendChild(buildSidebar());
  root.appendChild(buildMain());
}

/* ---------------------------------------------------------------- */
/* Sidebar                                                           */
/* ---------------------------------------------------------------- */

function buildSidebar() {
  const sidebar = document.createElement('aside');
  sidebar.className = 'sidebar';

  sidebar.innerHTML = `
    <div class="brand">
      <div class="brand-icon">${icon('grid')}</div>
      <div class="brand-text">
        <div class="brand-title">Workspace</div>
        <div class="brand-subtitle">TaskFlow</div>
      </div>
    </div>
    <button class="new-task-btn" id="new-task-btn"><span class="plus">+</span> New Task</button>
    <div class="projects-header">
      <span>PROJECTS</span>
      <span class="projects-add" id="add-project-btn" title="Add project">+</span>
    </div>
    <nav class="project-list" id="project-list"></nav>
  `;

  const list = sidebar.querySelector('#project-list');
  const isSearching = state.searchQuery.trim().length > 0;

  TodoController.getProjects().forEach((project) => {
    const item = document.createElement('a');
    item.href = '#';
    item.className =
      'project-item' + (project.id === state.currentProjectId && !isSearching ? ' active' : '');
    item.dataset.id = project.id;
    item.innerHTML = `${icon('folder')} <span>${escapeHTML(project.name)}</span>`;
    item.addEventListener('click', (e) => {
      e.preventDefault();
      state.currentProjectId = project.id;
      state.searchQuery = '';
      render();
    });
    list.appendChild(item);
  });

  sidebar.querySelector('#new-task-btn').addEventListener('click', openNewTaskModal);
  sidebar.querySelector('#add-project-btn').addEventListener('click', openNewProjectModal);

  return sidebar;
}

/* ---------------------------------------------------------------- */
/* Main area: topbar (with search) + content                         */
/* ---------------------------------------------------------------- */

function buildMain() {
  const main = document.createElement('div');
  main.className = 'main';

  const currentProject = TodoController.getProjects().find((p) => p.id === state.currentProjectId);
  const isSearching = state.searchQuery.trim().length > 0;
  const stats = TodoController.getProjectStats(state.currentProjectId);

  main.innerHTML = `
    <header class="topbar">
      <button class="icon-btn menu-btn">${icon('menu')}</button>
      <h1 class="page-title">TaskFlow</h1>
      <span class="page-sub">${isSearching ? 'Search results' : escapeHTML(currentProject.name)}</span>
      <div class="topbar-right">
        <span class="task-count">${stats.total} task${stats.total === 1 ? '' : 's'} &middot; ${stats.done} done</span>
        <div class="search-wrap">
          ${icon('search')}
          <input type="text" id="search-input" placeholder="Search tasks..." autocomplete="off" value="${escapeHTML(state.searchQuery)}">
        </div>
      </div>
    </header>
    <div class="content" id="content"></div>
  `;

  const searchInput = main.querySelector('#search-input');
  // Only the content area + a couple of small labels update on keystroke,
  // so the input never loses focus while typing.
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    updateContentOnly();
    updatePageSub();
    updateSidebarActiveOnly();
  });

  main.querySelector('#content').appendChild(buildContent());

  return main;
}

function updateContentOnly() {
  const contentEl = document.getElementById('content');
  contentEl.innerHTML = '';
  contentEl.appendChild(buildContent());
}

function updatePageSub() {
  const el = document.querySelector('.page-sub');
  if (!el) return;
  const isSearching = state.searchQuery.trim().length > 0;
  const currentProject = TodoController.getProjects().find((p) => p.id === state.currentProjectId);
  el.textContent = isSearching ? 'Search results' : currentProject.name;
}

function updateSidebarActiveOnly() {
  const isSearching = state.searchQuery.trim().length > 0;
  document.querySelectorAll('.project-item').forEach((el) => el.classList.remove('active'));
  if (!isSearching) {
    const activeEl = document.querySelector(`.project-item[data-id="${state.currentProjectId}"]`);
    if (activeEl) activeEl.classList.add('active');
  }
}

/* ---------------------------------------------------------------- */
/* Content: hero/stats + task list, OR search results                */
/* ---------------------------------------------------------------- */

function buildContent() {
  const container = document.createElement('div');
  const isSearching = state.searchQuery.trim().length > 0;

  if (isSearching) {
    const results = TodoController.searchTodos(state.searchQuery);
    container.innerHTML = `<h3 class="section-title">Results for &ldquo;${escapeHTML(state.searchQuery)}&rdquo;</h3>`;
    const list = document.createElement('div');
    list.className = 'task-list';
    if (results.length === 0) {
      list.innerHTML = `<p class="empty-msg">No tasks match that search.</p>`;
    } else {
      results.forEach((todo) => list.appendChild(buildTaskItem(todo, true)));
    }
    container.appendChild(list);
    return container;
  }

  const stats = TodoController.getProjectStats(state.currentProjectId);
  const todosForProject = TodoController.getTodosByProject(state.currentProjectId);

  let heroMsg;
  if (stats.total === 0) {
    heroMsg = 'No tasks yet. Click "New Task" to add one.';
  } else if (stats.pending === 0) {
    heroMsg = 'All tasks completed! Great work! 🎉';
  } else {
    heroMsg = `You have ${stats.pending} task${stats.pending === 1 ? '' : 's'} in progress.`;
  }

  container.innerHTML = `
    <div class="hero-row">
      <div class="hero-card">
        <h2>Your Tasks</h2>
        <p class="hero-msg">${heroMsg}</p>
        <div class="hero-stats">
          <div class="stat"><div class="stat-label">ACTIVE TASKS</div><div class="stat-value">${stats.pending}</div></div>
          <div class="stat"><div class="stat-label">COMPLETED</div><div class="stat-value">${stats.done}</div></div>
        </div>
      </div>
      <div class="mini-card mini-done">
        <div class="mini-icon">${icon('check')}</div>
        <div class="mini-number">${stats.done}</div>
        <div class="mini-label">Done</div>
      </div>
      <div class="mini-card mini-pending">
        <div class="mini-icon mini-icon-dark">${icon('clock')}</div>
        <div class="mini-number mini-number-dark">${stats.pending}</div>
        <div class="mini-label mini-label-dark">Pending</div>
      </div>
    </div>
    <h3 class="section-title">Tasks</h3>
    <div class="task-list" id="task-list"></div>
  `;

  const list = container.querySelector('#task-list');
  if (todosForProject.length === 0) {
    list.innerHTML = `<p class="empty-msg">No tasks yet. Click "New Task" to add one.</p>`;
  } else {
    todosForProject.forEach((todo) => list.appendChild(buildTaskItem(todo)));
  }

  return container;
}

function buildTaskItem(todo, showProjectTag = false) {
  const item = document.createElement('div');
  item.className = 'task-card';

  const flagged = todo.isDueSoon() || todo.isOverdue();
  const dateLabel = todo.dueDate ? format(parseISO(todo.dueDate), 'MMM d, yyyy') : 'No due date';
  const project = showProjectTag
    ? TodoController.getProjects().find((p) => p.id === todo.projectId)
    : null;

  item.innerHTML = `
    <label class="task-check">
      <input type="checkbox" ${todo.completed ? 'checked' : ''}>
      <span class="checkmark">${todo.completed ? icon('checkWhite') : ''}</span>
    </label>
    <span class="priority-dot priority-${todo.priority.toLowerCase()}" title="${todo.priority} priority"></span>
    <span class="task-name ${todo.completed ? 'completed' : ''}">${escapeHTML(todo.title)}</span>
    ${project ? `<span class="task-project-tag">${escapeHTML(project.name)}</span>` : ''}
    <span class="task-date ${flagged ? 'due-red' : ''}">${icon('clockSmall')} ${dateLabel}</span>
    <button class="task-chevron-btn" title="View details">${icon('chevron')}</button>
  `;

  item.querySelector('.task-check input').addEventListener('change', () => {
    TodoController.toggleComplete(todo.id);
    render();
  });

  item.querySelector('.task-chevron-btn').addEventListener('click', () => openTaskDetailModal(todo.id));

  return item;
}

/* ---------------------------------------------------------------- */
/* Modals                                                             */
/* ---------------------------------------------------------------- */

function openModal(innerHTML, onMount) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';
  overlay.innerHTML = `<div class="modal">${innerHTML}</div>`;
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', escToClose);
  document.body.appendChild(overlay);
  if (onMount) onMount(overlay);
}

function escToClose(e) {
  if (e.key === 'Escape') closeModal();
}

function closeModal() {
  const existing = document.getElementById('modal-overlay');
  if (existing) existing.remove();
  document.removeEventListener('keydown', escToClose);
}

function openNewTaskModal() {
  const projectOptions = TodoController.getProjects()
    .map(
      (p) =>
        `<option value="${p.id}" ${p.id === state.currentProjectId ? 'selected' : ''}>${escapeHTML(p.name)}</option>`
    )
    .join('');

  const html = `
    <div class="modal-header">
      <h2>New Task</h2>
      <button class="modal-close" id="modal-close">${icon('x')}</button>
    </div>
    <form id="new-task-form" class="modal-form">
      <label>Task Name
        <input type="text" name="title" required placeholder="e.g. Finish report" autofocus>
      </label>
      <label>Description
        <textarea name="description" rows="3" placeholder="Add more detail..."></textarea>
      </label>
      <label>Project
        <select name="projectId">${projectOptions}</select>
      </label>
      <div class="modal-row">
        <label>Priority
          <select name="priority">
            <option value="Low">Low</option>
            <option value="Medium" selected>Medium</option>
            <option value="High">High</option>
          </select>
        </label>
        <label>Due Date
          <input type="date" name="dueDate" required>
        </label>
      </div>
      <button type="submit" class="modal-submit">Add Task</button>
    </form>
  `;

  openModal(html, (overlay) => {
    overlay.querySelector('#modal-close').addEventListener('click', closeModal);
    overlay.querySelector('#new-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(e.target);
      const title = data.get('title');
      if (!title || !title.trim()) return;
      TodoController.addTodo({
        title,
        description: data.get('description'),
        dueDate: data.get('dueDate'),
        priority: data.get('priority'),
        projectId: data.get('projectId'),
      });
      closeModal();
      render();
    });
  });
}

function openNewProjectModal() {
  const html = `
    <div class="modal-header">
      <h2>New Project</h2>
      <button class="modal-close" id="modal-close">${icon('x')}</button>
    </div>
    <form id="new-project-form" class="modal-form">
      <label>Project Name
        <input type="text" name="name" required placeholder="e.g. Work" autofocus>
      </label>
      <button type="submit" class="modal-submit">Create Project</button>
    </form>
  `;

  openModal(html, (overlay) => {
    overlay.querySelector('#modal-close').addEventListener('click', closeModal);
    overlay.querySelector('#new-project-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(e.target);
      const name = data.get('name');
      if (!name || !name.trim()) return;
      const project = TodoController.addProject(name);
      state.currentProjectId = project.id;
      state.searchQuery = '';
      closeModal();
      render();
    });
  });
}

function openTaskDetailModal(id) {
  const todo = TodoController.getTodoById(id);
  if (!todo) return;
  const project = TodoController.getProjects().find((p) => p.id === todo.projectId);
  const dateLabel = todo.dueDate ? format(parseISO(todo.dueDate), 'MMMM d, yyyy') : 'No due date';
  const flagged = todo.isDueSoon() || todo.isOverdue();

  const html = `
    <div class="modal-header">
      <h2>${escapeHTML(todo.title)}</h2>
      <button class="modal-close" id="modal-close">${icon('x')}</button>
    </div>
    <div class="modal-detail">
      <p class="detail-desc">${todo.description ? escapeHTML(todo.description) : 'No description provided.'}</p>
      <div class="detail-meta">
        <span class="badge priority-badge priority-${todo.priority.toLowerCase()}">${todo.priority} priority</span>
        <span class="badge">${escapeHTML(project ? project.name : '')}</span>
        <span class="badge ${flagged ? 'badge-red' : ''}">${dateLabel}</span>
        ${todo.completed ? '<span class="badge badge-done">Completed</span>' : ''}
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn-delete" id="delete-task-btn">Delete Task</button>
    </div>
  `;

  openModal(html, (overlay) => {
    overlay.querySelector('#modal-close').addEventListener('click', closeModal);
    overlay.querySelector('#delete-task-btn').addEventListener('click', () => {
      TodoController.deleteTodo(todo.id);
      closeModal();
      render();
    });
  });
}

function openAlarmModal(message) {
  const html = `
    <div class="modal-header alarm-header">
      <h2>${icon('bell')} Reminder</h2>
    </div>
    <p class="alarm-message">${escapeHTML(message)}</p>
    <div class="modal-actions">
      <button class="modal-submit" id="alarm-ok">Got it</button>
    </div>
  `;
  openModal(html, (overlay) => {
    overlay.querySelector('#alarm-ok').addEventListener('click', closeModal);
  });
}

/* ---------------------------------------------------------------- */
/* Due-soon alarm checks                                              */
/* ---------------------------------------------------------------- */

function startDueSoonChecks() {
  checkDueSoon();
  // Re-check periodically in case the app is left open across midnight,
  // or a task crosses into the "due soon" window while the tab is open.
  setInterval(checkDueSoon, 60 * 1000);
}

function checkDueSoon() {
  const dueSoon = TodoController.getDueSoonTodos();
  if (dueSoon.length === 0) return;

  if (dueSoon.length === 1) {
    const todo = dueSoon[0];
    const days = todo.getDaysUntilDue();
    const message =
      days === 0
        ? `You have "${todo.title}" task due today!`
        : `You have "${todo.title}" task due in one day`;
    openAlarmModal(message);
  } else {
    const names = dueSoon.map((t) => `"${t.title}"`).join(', ');
    openAlarmModal(`You have tasks due soon: ${names}`);
  }

  dueSoon.forEach((t) => TodoController.markNotified(t.id));
}

/* ---------------------------------------------------------------- */
/* Utils                                                              */
/* ---------------------------------------------------------------- */

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}