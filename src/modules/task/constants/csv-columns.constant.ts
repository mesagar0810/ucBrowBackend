export const CSV_COLUMNS = {
  FARM: 'Farm',
  TASK_CATEGORY: 'Task Category',
  CROP: 'Crop',
  PLOT: 'Plot',
  ASSIGNEE: 'Assignee',
  SCHEDULED_DATE: 'Scheduled Date',
  DESCRIPTION: 'Description',
  INSTRUCTIONS: 'Instructions',
  PRIORITY: 'Priority',
};

/** Assigned date is not a CSV column; it is set automatically when the task is created. */
export const REQUIRED_COLUMNS = [
  CSV_COLUMNS.FARM,
  CSV_COLUMNS.TASK_CATEGORY,
  CSV_COLUMNS.ASSIGNEE,
  CSV_COLUMNS.SCHEDULED_DATE,
];

export const OPTIONAL_COLUMNS = [
  CSV_COLUMNS.CROP,
  CSV_COLUMNS.PLOT,
  CSV_COLUMNS.DESCRIPTION,
  CSV_COLUMNS.INSTRUCTIONS,
  CSV_COLUMNS.PRIORITY,
];

export const ALLOWED_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT', ''];
