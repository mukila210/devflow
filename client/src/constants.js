export const STATUSES = ['Todo', 'In Progress', 'In Review', 'Done'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const TYPES = ['Bug', 'Feature', 'Task'];
export const TRANSITIONS = {
  'Todo': ['In Progress'],
  'In Progress': ['Todo', 'In Review'],
  'In Review': ['In Progress', 'Done'],
  'Done': ['In Progress'],
};