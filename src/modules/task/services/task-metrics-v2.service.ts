import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import {
  getEndOfToday,
  INDIA_TIMEZONE,
} from '../../../common/utils/date.utils';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type MetricDimension = 'farm' | 'category' | 'status' | 'plot' | 'crop';

export interface TaskMetricsV2Filters {
  groupBy?: MetricDimension[];

  // when true, each status entry also carries a priority breakdown
  // (more expensive: 28 vs 10 conditional aggregates per query)
  breakdown?: boolean;

  // timeline context (same semantics as v1)
  timelineContextFrom?: string;
  timelineContextTo?: string;

  // optional narrow filters
  status?: string[];
  priority?: string[];
  farmId?: string[];
  plotId?: string[];
  categoryId?: string[];
  cultivationId?: string[];
  cropId?: string[];
  cropPlanId?: string[];

  // date-range filters
  createdFrom?: string;
  createdTo?: string;
  assignedFrom?: string;
  assignedTo?: string;
  scheduledFrom?: string;
  scheduledTo?: string;
  completedFrom?: string;
  completedTo?: string;
  cancelledFrom?: string;
  cancelledTo?: string;

  // pagination / ordering for grouped rows
  limit?: number;
  offset?: number;
}

export interface PriorityCounts {
  LOW: number;
  MEDIUM: number;
  HIGH: number;
  URGENT: number;
}

// A single status bucket. `priority` is present only when breakdown=true.
export interface StatusEntry {
  count: number;
  priority?: PriorityCounts;
}

export interface StatusMap {
  TODO: StatusEntry;
  IN_PROGRESS: StatusEntry;
  ON_HOLD: StatusEntry;
  IN_REVIEW: StatusEntry;
  COMPLETED: StatusEntry;
  CANCELLED: StatusEntry;
}

// Shared shape for both the top-level summary and each grouped row's counts.
export interface Counts {
  total: number;
  status: StatusMap;
  priority: PriorityCounts;
}

export interface TimeRangeMetrics {
  tasksStarted: number;
  tasksCompleted: number;
  tasksCancelled: number;
  tasksScheduled: number;
  tasksPending: number;
  tasksOnHold: number;
}

export interface MetricsV2Row {
  // populated only when the corresponding dimension is in groupBy
  farm?: { id: string; name: string; code: string | null } | null;
  category?: { id: string; name: string } | null;
  status?: string | null;
  plot?: { id: string; name: string; code: string | null } | null;
  crop?: { id: string; name: string } | null;

  counts: Counts;
}

export interface TaskMetricsV2Response {
  groupBy: MetricDimension[];
  breakdown: boolean;
  summary: Counts;
  timeRangeMetrics?: TimeRangeMetrics;
  data: MetricsV2Row[];
}

// ---------------------------------------------------------------------------
// Whitelist — prevents SQL injection via groupBy param
// ---------------------------------------------------------------------------

const ALLOWED_DIMENSIONS: MetricDimension[] = [
  'farm',
  'category',
  'status',
  'plot',
  'crop',
];

// Maps dimension name → { join SQL, select expression, group-by column, label columns }
const DIMENSION_META: Record<
  MetricDimension,
  {
    join: string;
    selectCols: string; // columns added to SELECT
    groupCols: string; // columns added to GROUP BY
    alias: string; // result key to aggregate into
  }
> = {
  farm: {
    join: `LEFT JOIN farms f ON f.id = t.farm_id AND f.deleted_at IS NULL`,
    selectCols: `f.id AS farm_id, f.name AS farm_name, f.code AS farm_code`,
    groupCols: `f.id, f.name, f.code`,
    alias: 'farm',
  },
  category: {
    join: `LEFT JOIN task_categories tc ON tc.id = t.category_id AND tc.deleted_at IS NULL`,
    selectCols: `tc.id AS category_id, tc.name AS category_name`,
    groupCols: `tc.id, tc.name`,
    alias: 'category',
  },
  status: {
    join: ``,
    selectCols: `t.status AS task_status`,
    groupCols: `t.status`,
    alias: 'status',
  },
  plot: {
    join: `LEFT JOIN plots p ON p.id = t.plot_id AND p.deleted_at IS NULL`,
    selectCols: `p.id AS plot_id, p.name AS plot_name, p.code AS plot_code`,
    groupCols: `p.id, p.name, p.code`,
    alias: 'plot',
  },
  crop: {
    join: `LEFT JOIN crops cr ON cr.id = t.crop_id AND cr.deleted_at IS NULL`,
    selectCols: `cr.id AS crop_id, cr.name AS crop_name`,
    groupCols: `cr.id, cr.name`,
    alias: 'crop',
  },
};

const STATUSES = [
  'TODO',
  'IN_PROGRESS',
  'ON_HOLD',
  'IN_REVIEW',
  'COMPLETED',
  'CANCELLED',
] as const;
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

// ---------------------------------------------------------------------------
// SQL aggregate column builders (status/priority are hard-coded constants,
// never user input — safe to interpolate)
// ---------------------------------------------------------------------------

// Default mode (10 aggregates): one count per status + one count per priority.
function flatCountCols(): string {
  const cols: string[] = [];
  for (const st of STATUSES) {
    cols.push(
      `COUNT(*) FILTER (WHERE t.status = '${st}')::int AS "status__${st}"`,
    );
  }
  for (const pr of PRIORITIES) {
    cols.push(
      `COUNT(*) FILTER (WHERE t.priority = '${pr}')::int AS "priority__${pr}"`,
    );
  }
  return cols.join(',\n        ');
}

// Breakdown mode (28 aggregates): one count per (status × priority) combo +
// one count per priority. Per-status totals are derived by summing priorities.
function crossCountCols(): string {
  const cols: string[] = [];
  for (const st of STATUSES) {
    for (const pr of PRIORITIES) {
      cols.push(
        `COUNT(*) FILTER (WHERE t.status = '${st}' AND t.priority = '${pr}')::int AS "st_${st}__${pr}"`,
      );
    }
  }
  for (const pr of PRIORITIES) {
    cols.push(
      `COUNT(*) FILTER (WHERE t.priority = '${pr}')::int AS "priority__${pr}"`,
    );
  }
  return cols.join(',\n        ');
}

@Injectable()
export class TaskMetricsV2Service {
  constructor(private readonly em: EntityManager) {}

  async getMetrics(
    filters: TaskMetricsV2Filters,
    restrictToUserId?: string,
  ): Promise<TaskMetricsV2Response> {
    const groupBy = this.validateGroupBy(filters.groupBy ?? []);
    const breakdown = filters.breakdown === true;
    const countCols = breakdown ? crossCountCols() : flatCountCols();

    const { sql: whereSql, params } = this.buildWhere(filters, restrictToUserId);

    // ------------------------------------------------------------------
    // Summary query (no grouping)
    // ------------------------------------------------------------------
    const summaryTimeWindow = this.buildTimeWindowCols(filters);

    const summarySql = `
      SELECT
        COUNT(*)::int AS total,
        ${countCols}
        ${summaryTimeWindow.cols}
      FROM tasks t
      WHERE ${whereSql}
    `;

    const summaryRaw = await this.em
      .getConnection()
      .execute(summarySql, [...params, ...summaryTimeWindow.params]);

    const s = summaryRaw[0] ?? {};

    // ------------------------------------------------------------------
    // Grouped query (only when groupBy has dimensions)
    // ------------------------------------------------------------------
    let groupedRows: MetricsV2Row[] = [];

    if (groupBy.length > 0) {
      const joins = groupBy
        .map((d) => DIMENSION_META[d].join)
        .filter(Boolean)
        .join('\n');

      const selectDims = groupBy
        .map((d) => DIMENSION_META[d].selectCols)
        .join(', ');

      const groupDims = groupBy
        .map((d) => DIMENSION_META[d].groupCols)
        .join(', ');

      const pageParams = [filters.limit ?? 200, filters.offset ?? 0];

      const groupedSql = `
        SELECT
          ${selectDims},
          COUNT(*)::int AS total,
          ${countCols}
        FROM tasks t
        ${joins}
        WHERE ${whereSql}
        GROUP BY ${groupDims}
        ORDER BY total DESC
        LIMIT ? OFFSET ?
      `;

      const raw = await this.em
        .getConnection()
        .execute(groupedSql, [...params, ...pageParams]);

      groupedRows = raw.map((r: any) => this.mapGroupedRow(r, groupBy, breakdown));
    }

    const response: TaskMetricsV2Response = {
      groupBy,
      breakdown,
      summary: this.buildCounts(s, breakdown),
      data: groupedRows,
    };

    if (summaryTimeWindow.hasWindow) {
      response.timeRangeMetrics = {
        tasksStarted: s.started_in_window ?? 0,
        tasksCompleted: s.completed_in_window ?? 0,
        tasksCancelled: s.cancelled_in_window ?? 0,
        tasksScheduled: s.scheduled_in_window ?? 0,
        tasksPending: s.scheduled_in_window_not_completed ?? 0,
        tasksOnHold: s.on_hold_in_window ?? 0,
      };
    }

    return response;
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  // Builds the shared { total, status, priority } shape from a raw SQL row.
  private buildCounts(r: any, breakdown: boolean): Counts {
    const status = {} as StatusMap;

    for (const st of STATUSES) {
      if (breakdown) {
        const priority: PriorityCounts = {
          LOW: r[`st_${st}__LOW`] ?? 0,
          MEDIUM: r[`st_${st}__MEDIUM`] ?? 0,
          HIGH: r[`st_${st}__HIGH`] ?? 0,
          URGENT: r[`st_${st}__URGENT`] ?? 0,
        };
        const count =
          priority.LOW + priority.MEDIUM + priority.HIGH + priority.URGENT;
        status[st] = { count, priority };
      } else {
        status[st] = { count: r[`status__${st}`] ?? 0 };
      }
    }

    return {
      total: r.total ?? 0,
      status,
      priority: {
        LOW: r['priority__LOW'] ?? 0,
        MEDIUM: r['priority__MEDIUM'] ?? 0,
        HIGH: r['priority__HIGH'] ?? 0,
        URGENT: r['priority__URGENT'] ?? 0,
      },
    };
  }

  private validateGroupBy(raw: MetricDimension[]): MetricDimension[] {
    if (raw.length > 3) {
      throw new BadRequestException('groupBy accepts at most 3 dimensions');
    }
    const invalid = raw.filter((d) => !ALLOWED_DIMENSIONS.includes(d));
    if (invalid.length) {
      throw new BadRequestException(
        `Invalid groupBy dimension(s): ${invalid.join(', ')}. Allowed: ${ALLOWED_DIMENSIONS.join(', ')}`,
      );
    }
    // dedupe preserving order
    return [...new Set(raw)];
  }

  /**
   * Builds the parameterised WHERE clause.
   * Returns { sql, params } — params array is extended in-place by the caller
   * for time-window columns so indices stay consistent.
   */
  private buildWhere(
    filters: TaskMetricsV2Filters,
    restrictToUserId?: string,
  ): { sql: string; params: unknown[] } {
    const clauses: string[] = ['t.deleted_at IS NULL'];
    const params: unknown[] = [];

    // ---- timeline context (mirrors v1 applyFilters logic) ----------------
    const fromDate = filters.timelineContextFrom
      ? new Date(filters.timelineContextFrom)
      : null;
    const toDate = filters.timelineContextTo
      ? new Date(filters.timelineContextTo)
      : null;
    const isFutureWindow =
      fromDate &&
      toDate &&
      fromDate.getTime() > getEndOfToday(INDIA_TIMEZONE).getTime();

    if (toDate) {
      if (isFutureWindow && fromDate) {
        params.push(fromDate, toDate);
        clauses.push(`(t.scheduled_date >= ? AND t.scheduled_date <= ?)`);
      } else {
        params.push(toDate);
        clauses.push(`(t.scheduled_date IS NULL OR t.scheduled_date <= ?)`);
      }
    }

    if (fromDate) {
      params.push(fromDate, fromDate);
      clauses.push(
        `(t.completed_at IS NULL AND t.cancelled_at IS NULL OR t.completed_at >= ? OR t.cancelled_at >= ?)`,
      );
    }

    // ---- restrict to a single user (my-tasks variant) --------------------
    if (restrictToUserId) {
      params.push(restrictToUserId);
      clauses.push(`t.assignee_id = ?`);
    }

    // ---- simple array filters -------------------------------------------
    const addArrayFilter = (col: string, values?: string[]) => {
      if (!values?.length) return;
      values.forEach((v) => params.push(v));
      clauses.push(`${col} IN (${values.map(() => '?').join(', ')})`);
    };

    addArrayFilter('t.status', filters.status);
    addArrayFilter('t.priority', filters.priority);
    addArrayFilter('t.farm_id', filters.farmId);
    addArrayFilter('t.plot_id', filters.plotId);
    addArrayFilter('t.category_id', filters.categoryId);
    addArrayFilter('t.cultivation_id', filters.cultivationId);
    addArrayFilter('t.crop_id', filters.cropId);
    addArrayFilter('t.crop_plan_id', filters.cropPlanId);

    // ---- date-range filters ---------------------------------------------
    const addDateRange = (col: string, from?: string, to?: string) => {
      if (from) { params.push(new Date(from)); clauses.push(`${col} >= ?`); }
      if (to)   { params.push(new Date(to));   clauses.push(`${col} <= ?`); }
    };

    addDateRange('t.created_at',     filters.createdFrom,   filters.createdTo);
    addDateRange('t.assigned_at',    filters.assignedFrom,  filters.assignedTo);
    addDateRange('t.scheduled_date', filters.scheduledFrom, filters.scheduledTo);
    addDateRange('t.completed_at',   filters.completedFrom, filters.completedTo);
    addDateRange('t.cancelled_at',   filters.cancelledFrom, filters.cancelledTo);

    return { sql: clauses.join(' AND '), params };
  }

  /**
   * Generates the extra SELECT columns + param values for time-window metrics.
   * Uses ? placeholders; caller appends .params when executing.
   */
  private buildTimeWindowCols(
    filters: TaskMetricsV2Filters,
  ): { cols: string; params: unknown[]; hasWindow: boolean } {
    if (!filters.timelineContextFrom || !filters.timelineContextTo) {
      return { cols: '', params: [], hasWindow: false };
    }

    const from = new Date(filters.timelineContextFrom);
    const to = new Date(filters.timelineContextTo);

    const cols = `,
      COUNT(*) FILTER (WHERE t.started_at  >= ? AND t.started_at  <= ?)::int AS started_in_window,
      COUNT(*) FILTER (WHERE t.completed_at >= ? AND t.completed_at <= ?)::int AS completed_in_window,
      COUNT(*) FILTER (WHERE t.cancelled_at >= ? AND t.cancelled_at <= ?)::int AS cancelled_in_window,
      COUNT(*) FILTER (WHERE t.scheduled_date >= ? AND t.scheduled_date <= ?)::int AS scheduled_in_window,
      COUNT(*) FILTER (
        WHERE t.scheduled_date >= ? AND t.scheduled_date <= ?
          AND (t.completed_at IS NULL OR t.completed_at > ?)
      )::int AS scheduled_in_window_not_completed,
      COUNT(*) FILTER (
        WHERE t.paused_at >= ? AND t.paused_at <= ?
          AND (t.completed_at IS NULL OR t.completed_at < ? OR t.completed_at > ?)
          AND (t.cancelled_at IS NULL OR t.cancelled_at < ? OR t.cancelled_at > ?)
      )::int AS on_hold_in_window`;

    const params = [
      from, to,       // started
      from, to,       // completed
      from, to,       // cancelled
      from, to,       // scheduled
      from, to, to,   // scheduled_not_completed
      from, to, from, to, from, to, // on_hold
    ];

    return { cols, params, hasWindow: true };
  }

  private mapGroupedRow(
    r: any,
    groupBy: MetricDimension[],
    breakdown: boolean,
  ): MetricsV2Row {
    const row: MetricsV2Row = {
      counts: this.buildCounts(r, breakdown),
    };

    if (groupBy.includes('farm')) {
      row.farm = r.farm_id
        ? { id: r.farm_id, name: r.farm_name, code: r.farm_code ?? null }
        : null;
    }
    if (groupBy.includes('category')) {
      row.category = r.category_id
        ? { id: r.category_id, name: r.category_name }
        : null;
    }
    if (groupBy.includes('status')) {
      row.status = r.task_status ?? null;
    }
    if (groupBy.includes('plot')) {
      row.plot = r.plot_id
        ? { id: r.plot_id, name: r.plot_name, code: r.plot_code ?? null }
        : null;
    }
    if (groupBy.includes('crop')) {
      row.crop = r.crop_id ? { id: r.crop_id, name: r.crop_name } : null;
    }

    return row;
  }
}
