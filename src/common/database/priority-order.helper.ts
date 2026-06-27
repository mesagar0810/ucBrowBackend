export function priorityWeightOrderSql(alias: string): string {
  return `CASE WHEN ${alias}.priority = 'URGENT' THEN 3 WHEN ${alias}.priority = 'HIGH' THEN 2 WHEN ${alias}.priority = 'MEDIUM' THEN 1 ELSE 0 END`;
}

export function taskPriorityWeightSubquery(rootAlias: string): string {
  return `(SELECT ${priorityWeightOrderSql('t')} FROM tasks t WHERE t.id = ${rootAlias}.task_id)`;
}
