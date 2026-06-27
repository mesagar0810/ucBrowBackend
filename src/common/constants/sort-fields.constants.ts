/**
 * Allowed sort fields for each module
 * Used for validation to prevent invalid field errors
 */

export const TASK_SORT_FIELDS = [
    'createdAt',
    'title',
    'scheduledDate',
    'assignedAt',
    'dueDate',
    'startedAt',
    'completedAt',
    'cancelledAt',
    'status',
    'priority',
    'mode',
    'farm',
    'category',
    'plot',
    'assignee',
    'createdBy',
    'category.name',
    'farm.name',
    'farm.code',
    'plot.code',
    'plot.name',
    'plot.area',
    'assignee.firstName',
    'assignee.lastName',
    'assignee.username',
    'createdBy.firstName',
    'createdBy.lastName',
    'createdBy.username',
    'cropPlan.name',
    'cropPlan.status',
    'cultivation.stage',
    'crop.name',
] as const;

export const FARM_SORT_FIELDS = [
    'createdAt',
    'name',
    'area',
    'locationAddress',
    'owner.firstName',
    'owner.lastName',
] as const;

export const PLOT_SORT_FIELDS = [
    'createdAt',
    'code',
    'name',
    'alias',
    'area',
    'farm.name',
] as const;

export const CROP_SORT_FIELDS = [
    'createdAt',
    'name',
    'odooId',
] as const;

export const VARIETY_SORT_FIELDS = [
    'createdAt',
    'name',
    'code',
    'harvestType',
    'crop.name',
] as const;

export const ACTIVITY_SORT_FIELDS = [
    'createdAt',
    'type',
    'startedAt',
    'endedAt',
    'labourHours',
    'labourCount',
    'status',
    'task.title',
    'task.status',
    'task.priority',
    'task.scheduledDate',
    'farm.name',
    'farm.code',
    'plot.code',
    'plot.name',
    'plot.area',
    'executor.firstName',
    'executor.lastName',
    'executor.username',
    'cropPlan.name',
    'cropPlan.status',
    'cultivation.stage',
] as const;

export const USER_SORT_FIELDS = [
    'createdAt',
    'username',
    'email',
    'firstName',
    'lastName',
] as const;

export const GROUP_SORT_FIELDS = [
    'createdAt',
    'name',
    'type',
] as const;

export const CULTIVATION_SORT_FIELDS = [
    'createdAt',
    'startDate',
    'endDate',
    'stage',
] as const;

export const CROP_PLAN_SORT_FIELDS = [
    'createdAt',
    'name',
    'startedAt',
    'endedAt',
    'status',
] as const;
