let idCounter = 0;

export default class Project {
  constructor({ name, id = null }) {
    this.id = id || `project-${Date.now()}-${idCounter++}`;
    this.name = name;
  }

  static fromObject(obj) {
    return new Project(obj);
  }
}