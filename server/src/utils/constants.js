exports.STATUSES = ['Todo', 'In Progress', 'In Review', 'Done'];
exports.PRIORITIES = ['Low', 'Medium', 'High'];
exports.TYPES = ['Bug', 'Feature', 'Task'];
// allowed status moves: from -> [to]
exports.TRANSITIONS = {
  'Todo': ['In Progress'],
  'In Progress': ['Todo', 'In Review'],
  'In Review': ['In Progress', 'Done'],
  'Done': ['In Progress'],
};