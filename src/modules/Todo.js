import { differenceInCalendarDays, parseISO } from 'date-fns';

let idCounter = 0;

// Todo is a class-based factory: every task in the app is an instance of this.
export default class Todo {
  constructor({
    title,
    description = '',
    dueDate = null,
    priority = 'Medium',
    projectId,
    completed = false,
    notified = false,
    id = null,
  }) {
    this.id = id || `todo-${Date.now()}-${idCounter++}`;
    this.title = title;
    this.description = description;
    this.dueDate = dueDate; // stored as 'YYYY-MM-DD' string (from <input type="date">)
    this.priority = priority; // 'Low' | 'Medium' | 'High'
    this.projectId = projectId;
    this.completed = completed;
    this.notified = notified; // whether the "due soon" alarm has already fired for this task
  }

  // How many calendar days until this task is due. Negative = overdue.
  getDaysUntilDue() {
    if (!this.dueDate) return Infinity;
    return differenceInCalendarDays(parseISO(this.dueDate), new Date());
  }

  isDueSoon() {
    if (this.completed || !this.dueDate) return false;
    const days = this.getDaysUntilDue();
    return days <= 1;
  }

  isOverdue() {
    if (this.completed || !this.dueDate) return false;
    return this.getDaysUntilDue() < 0;
  }

  // Rehydrates a plain object (e.g. from localStorage/JSON) back into a real
  // Todo instance so it regains its methods (getDaysUntilDue, isDueSoon, etc).
  static fromObject(obj) {
    return new Todo(obj);
  }
}