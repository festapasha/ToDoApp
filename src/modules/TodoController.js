// This module owns all application state and logic: creating/deleting todos
// and projects, marking things complete, sorting, searching, and computing
// stats. It never touches the DOM - DOMController calls into this module and
// re-renders based on what it gets back.

import Todo from './Todo';
import Project from './Project';
import { saveProjects, loadProjects, saveTodos, loadTodos } from './Storage';

const DEFAULT_PROJECT_NAME = 'Inbox';
const PRIORITY_WEIGHT = { Low: 1, Medium: 2, High: 3 };

let projects = [];
let todos = [];

function init() {
  const loadedProjects = loadProjects();
  const loadedTodos = loadTodos();

  if (loadedProjects && loadedProjects.length > 0) {
    projects = loadedProjects.map(Project.fromObject);
  } else {
    // First time the app is ever opened: create the default project.
    projects = [new Project({ name: DEFAULT_PROJECT_NAME })];
    saveProjects(projects);
  }

  todos = loadedTodos ? loadedTodos.map(Todo.fromObject) : [];
}

function getProjects() {
  return projects;
}

function getDefaultProject() {
  return projects[0];
}

function addProject(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return null;
  const project = new Project({ name: trimmed });
  projects.push(project);
  saveProjects(projects);
  return project;
}

function addTodo({ title, description, dueDate, priority, projectId }) {
  const todo = new Todo({
    title: (title || '').trim(),
    description: (description || '').trim(),
    dueDate,
    priority,
    projectId,
  });
  todos.push(todo);
  saveTodos(todos);
  return todo;
}

function deleteTodo(id) {
  todos = todos.filter((t) => t.id !== id);
  saveTodos(todos);
}

function toggleComplete(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos(todos);
  }
}

function getTodoById(id) {
  return todos.find((t) => t.id === id);
}

function getTodosByProject(projectId) {
  return sortTodos(todos.filter((t) => t.projectId === projectId));
}

function searchTodos(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];
  return sortTodos(todos.filter((t) => t.title.toLowerCase().includes(q)));
}

function getProjectStats(projectId) {
  const projectTodos = todos.filter((t) => t.projectId === projectId);
  const done = projectTodos.filter((t) => t.completed).length;
  const pending = projectTodos.filter((t) => !t.completed).length;
  return { done, pending, total: projectTodos.length };
}

// Sorting rule: incomplete tasks always float above completed ones. Within
// that, a task's "urgency score" combines its chosen priority with how soon
// it's due, so a High-priority task generally sits above a Low-priority one,
// but a task due very soon still climbs the list within its own priority band.
function sortTodos(list) {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const aScore = PRIORITY_WEIGHT[a.priority] * 100 - a.getDaysUntilDue();
    const bScore = PRIORITY_WEIGHT[b.priority] * 100 - b.getDaysUntilDue();
    return bScore - aScore;
  });
}

// Tasks due today or tomorrow that haven't triggered their reminder yet.
function getDueSoonTodos() {
  return todos.filter((t) => {
    if (t.completed || t.notified || !t.dueDate) return false;
    const days = t.getDaysUntilDue();
    return days === 0 || days === 1;
  });
}

function markNotified(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.notified = true;
    saveTodos(todos);
  }
}

export default {
  init,
  getProjects,
  getDefaultProject,
  addProject,
  addTodo,
  deleteTodo,
  toggleComplete,
  getTodoById,
  getTodosByProject,
  searchTodos,
  getProjectStats,
  getDueSoonTodos,
  markNotified,
};