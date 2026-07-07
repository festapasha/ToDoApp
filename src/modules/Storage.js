// This module's only job is talking to localStorage. It knows nothing about
// Todo/Project classes or app logic - it just saves and loads plain data,
// and never throws even if localStorage is empty, corrupted, or unavailable.

const PROJECTS_KEY = 'taskflow_projects';
const TODOS_KEY = 'taskflow_todos';

export function saveProjects(projects) {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (err) {
    console.error('Could not save projects to localStorage:', err);
  }
}

export function loadProjects() {
  try {
    const data = localStorage.getItem(PROJECTS_KEY);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error('Could not load projects from localStorage:', err);
    return null;
  }
}

export function saveTodos(todos) {
  try {
    localStorage.setItem(TODOS_KEY, JSON.stringify(todos));
  } catch (err) {
    console.error('Could not save todos to localStorage:', err);
  }
}

export function loadTodos() {
  try {
    const data = localStorage.getItem(TODOS_KEY);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error('Could not load todos from localStorage:', err);
    return null;
  }
}