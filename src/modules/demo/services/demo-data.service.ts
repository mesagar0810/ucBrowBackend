import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { Farm } from '../../farm/entities/farm.entity';
import { Plot } from '../../plot/entities/plot.entity';
import { Task, TaskPriority, TaskStatus } from '../../task/entities/task.entity';
import { Activity } from '../../activity/entities/activity.entity';
import { TaskCategory } from '../../task-category/entities/task-category.entity';
import { User } from '../../user/entities/user.entity';
import { getStartOfToday, INDIA_TIMEZONE } from '../../../common/utils/date.utils';

// Stable identifiers used to find-or-create the demo scaffold. Everything the
// service touches is tagged with metadata.isDemo so it can never be confused
// with (or clobber) real data.
const DEMO_FARM_NAME = 'Demo Farm';
const DEMO_PLOT_CODE = 'DEMO-PLOT-01';
const DEMO_CATEGORY_NAME = 'Demo / Testing';

// The accounts the daily set is created for. The same set is mirrored for each.
const FIELD_USER_USERNAME =
  process.env.DEMO_FIELD_USER_USERNAME || 'demo_fielduser';
const SUPERVISOR_USERNAME =
  process.env.DEMO_SUPERVISOR_USERNAME || 'demo_fieldsupervisor';
const ASSIGNEE_USERNAMES = [FIELD_USER_USERNAME, SUPERVISOR_USERNAME];

const ONE_HOUR_MS = 60 * 60 * 1000;

// The demo set per assignee: 5 tasks across 5 real categories (excluding
// "Other"). Description + instructions are sampled live from real tasks in the
// same category so the demo reflects genuine farm content.
interface DemoTaskSpec {
  categoryName: string;
  status: TaskStatus;
  priority: TaskPriority;
  activityCount: number;
}

const TASK_SET_SPECS: DemoTaskSpec[] = [
  {
    categoryName: 'Spraying / Drenching',
    status: TaskStatus.COMPLETED,
    priority: TaskPriority.HIGH,
    activityCount: 2,
  },
  {
    categoryName: 'Sowing',
    status: TaskStatus.IN_PROGRESS,
    priority: TaskPriority.MEDIUM,
    activityCount: 1,
  },
  {
    categoryName: 'Maintenance',
    status: TaskStatus.IN_PROGRESS,
    priority: TaskPriority.MEDIUM,
    activityCount: 2,
  },
  {
    categoryName: 'Irrigation',
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    activityCount: 0,
  },
  {
    categoryName: 'Field Preparation',
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    activityCount: 0,
  },
];

export interface DemoRefreshResult {
  archivedTasks: number;
  archivedActivities: number;
  createdTasks: number;
}

@Injectable()
export class DemoDataService {
  private readonly logger = new Logger(DemoDataService.name);

  constructor(private readonly em: EntityManager) {}

  /**
   * Full daily cycle: ensure the demo farm/plot/category exist, archive
   * yesterday's (and older) demo tasks + their activities, then rebuild the
   * demo task set (5 tasks + activities per assignee) for today. Idempotent and
   * safe to run repeatedly.
   *
   * Runs on a forked EntityManager so it never shares the global identity map
   * (mirrors the pattern used by the fyllo ingestion cron).
   */
  async runDailyDemoRefresh(): Promise<DemoRefreshResult> {
    const em = this.em.fork();

    const { farm, plot, category } = await this.ensureScaffold(em);

    const { archivedTasks, archivedActivities } =
      await this.archiveOldDemoTasks(em);

    const createdTasks = await this.createTodaysTasks(em, farm, plot, category);

    const result: DemoRefreshResult = {
      archivedTasks,
      archivedActivities,
      createdTasks,
    };

    this.logger.log(
      `Demo refresh complete: archived ${archivedTasks} task(s) + ` +
        `${archivedActivities} activity(ies), created ${createdTasks} new task(s).`,
    );

    return result;
  }

  // ---------------------------------------------------------------------------
  // Scaffold: demo farm + plot + category (find-or-create, idempotent)
  // ---------------------------------------------------------------------------

  private async ensureScaffold(em: EntityManager): Promise<{
    farm: Farm;
    plot: Plot;
    category: TaskCategory;
  }> {
    // Farm — match an existing demo farm first so we never create duplicates
    // (covers the one already created manually in each environment).
    let farm = await em.findOne(Farm, {
      $or: [{ metadata: { isDemo: true } }, { name: DEMO_FARM_NAME }],
      deletedAt: null,
    });
    if (!farm) {
      farm = new Farm(DEMO_FARM_NAME);
      farm.locationAddress = 'Demo location (testing)';
      farm.metadata = { isDemo: true };
      await em.persistAndFlush(farm);
      this.logger.log(`Created demo farm ${farm.id}`);
    } else if (!farm.metadata?.isDemo) {
      farm.metadata = { ...(farm.metadata ?? {}), isDemo: true };
      await em.persistAndFlush(farm);
      this.logger.log(`Tagged existing demo farm ${farm.id} with isDemo`);
    }

    // Plot under the demo farm
    let plot = await em.findOne(Plot, {
      farm: farm.id,
      code: DEMO_PLOT_CODE,
      deletedAt: null,
    });
    if (!plot) {
      plot = new Plot(em.getReference(Farm, farm.id), DEMO_PLOT_CODE);
      plot.name = 'Demo Plot';
      plot.metadata = { isDemo: true };
      await em.persistAndFlush(plot);
      this.logger.log(`Created demo plot ${plot.id}`);
    }

    // Category (name is unique) — reuse if present
    let category = await em.findOne(TaskCategory, {
      name: DEMO_CATEGORY_NAME,
    });
    if (!category) {
      category = new TaskCategory(DEMO_CATEGORY_NAME);
      category.description = 'Category for auto-generated demo/testing tasks.';
      await em.persistAndFlush(category);
      this.logger.log(`Created demo category ${category.id}`);
    }

    return { farm, plot, category };
  }

  // ---------------------------------------------------------------------------
  // Archive: soft-delete demo tasks older than today + their activities
  // ---------------------------------------------------------------------------

  private async archiveOldDemoTasks(em: EntityManager): Promise<{
    archivedTasks: number;
    archivedActivities: number;
  }> {
    const startOfToday = getStartOfToday(INDIA_TIMEZONE);

    // Demo tasks created before today that are still live.
    const oldTasks = await em.find(Task, {
      metadata: { isDemo: true },
      deletedAt: null,
      createdAt: { $lt: startOfToday },
    });

    if (oldTasks.length === 0) {
      return { archivedTasks: 0, archivedActivities: 0 };
    }

    const now = new Date();
    const oldTaskIds = oldTasks.map((t) => t.id);

    // Soft-delete the activities of those tasks first (native update — efficient
    // and avoids loading potentially many rows into the identity map).
    const archivedActivities = await em.nativeUpdate(
      Activity,
      { task: { $in: oldTaskIds }, deletedAt: null },
      { deletedAt: now },
    );

    // Then soft-delete the tasks themselves.
    const archivedTasks = await em.nativeUpdate(
      Task,
      { id: { $in: oldTaskIds }, deletedAt: null },
      { deletedAt: now },
    );

    return { archivedTasks, archivedActivities };
  }

  // ---------------------------------------------------------------------------
  // Create: build the demo set (5 tasks + activities) for each assignee
  // ---------------------------------------------------------------------------

  private async createTodaysTasks(
    em: EntityManager,
    farm: Farm,
    plot: Plot,
    fallbackCategory: TaskCategory,
  ): Promise<number> {
    const startOfToday = getStartOfToday(INDIA_TIMEZONE);
    const creator = await this.resolveCreator(em);
    if (!creator) {
      this.logger.warn(
        'No user found to set as task creator; skipping demo task creation.',
      );
      return 0;
    }

    let created = 0;

    for (const username of ASSIGNEE_USERNAMES) {
      const assignee = await em.findOne(User, { username, deletedAt: null });
      if (!assignee) {
        this.logger.warn(
          `Assignee "${username}" not found; skipping that demo set.`,
        );
        continue;
      }

      // Idempotency: skip the whole set if this user already has a live demo
      // task created today.
      const existing = await em.count(Task, {
        metadata: { isDemo: true },
        deletedAt: null,
        assignee: assignee.id,
        createdAt: { $gte: startOfToday },
      });
      if (existing > 0) {
        continue;
      }

      for (const spec of TASK_SET_SPECS) {
        const category =
          (await em.findOne(TaskCategory, { name: spec.categoryName })) ??
          fallbackCategory;
        const content = await this.sampleTaskContent(
          em,
          category.id,
          spec.categoryName,
        );

        const now = new Date();
        const task = new Task(
          spec.categoryName,
          em.getReference(TaskCategory, category.id),
          em.getReference(User, creator.id),
        );
        task.description = content.description;
        task.instructions = content.instructions;
        task.assignee = em.getReference(User, assignee.id);
        task.farm = em.getReference(Farm, farm.id);
        task.plot = em.getReference(Plot, plot.id);
        task.priority = spec.priority;
        task.status = spec.status;
        task.scheduledDate = now;
        task.dueDate = now;
        task.assignedAt = now;
        task.metadata = { isDemo: true };

        if (spec.status === TaskStatus.COMPLETED) {
          task.startedAt = new Date(now.getTime() - 3 * ONE_HOUR_MS);
          task.completedAt = new Date(now.getTime() - 1 * ONE_HOUR_MS);
        } else if (spec.status === TaskStatus.IN_PROGRESS) {
          task.startedAt = new Date(now.getTime() - 2 * ONE_HOUR_MS);
        }

        em.persist(task);
        created += 1;

        for (let i = 0; i < spec.activityCount; i++) {
          const activity = await this.buildActivity(
            em,
            task,
            assignee,
            farm,
            plot,
            spec.status,
            i,
          );
          em.persist(activity);
        }
      }
    }

    if (created > 0) {
      await em.flush();
    }

    return created;
  }

  /**
   * Samples description + instructions from a real (non-demo) task in the given
   * category so demo tasks read like genuine farm work. Prefers rows that have
   * instructions; falls back to a generic line when the category has no data.
   */
  private async sampleTaskContent(
    em: EntityManager,
    categoryId: string,
    categoryName: string,
  ): Promise<{ description: string; instructions?: string }> {
    const rows: any[] = await em.getConnection().execute(
      `SELECT description, instructions FROM tasks
         WHERE category_id = ?
           AND deleted_at IS NULL
           AND description IS NOT NULL AND description <> ''
           AND (metadata->>'isDemo') IS DISTINCT FROM 'true'
         ORDER BY (instructions IS NULL) ASC, random()
         LIMIT 1`,
      [categoryId],
    );

    if (rows?.length) {
      const description: string = rows[0].description;
      return {
        description,
        instructions: rows[0].instructions ?? description,
      };
    }

    return { description: `${categoryName} (demo)`, instructions: undefined };
  }

  /**
   * Samples type + description from a real (non-demo) activity.
   */
  private async sampleActivityText(
    em: EntityManager,
  ): Promise<{ type: string; description: string }> {
    const rows: any[] = await em.getConnection().execute(
      `SELECT a.type, a.description FROM activities a
         JOIN tasks t ON t.id = a.task_id
         WHERE a.description IS NOT NULL AND a.description <> ''
           AND (t.metadata->>'isDemo') IS DISTINCT FROM 'true'
         ORDER BY random()
         LIMIT 1`,
    );

    if (rows?.length) {
      return {
        type: rows[0].type ?? 'task_update',
        description: rows[0].description,
      };
    }

    return { type: 'task_update', description: 'Work in progress.' };
  }

  private async buildActivity(
    em: EntityManager,
    task: Task,
    executor: User,
    farm: Farm,
    plot: Plot,
    taskStatus: TaskStatus,
    index: number,
  ): Promise<Activity> {
    const sample = await this.sampleActivityText(em);
    const activity = new Activity(sample.type, task);
    activity.description = sample.description;
    activity.executor = em.getReference(User, executor.id);
    activity.farm = em.getReference(Farm, farm.id);
    activity.plot = em.getReference(Plot, plot.id);

    const now = new Date();
    if (taskStatus === TaskStatus.COMPLETED) {
      activity.status = TaskStatus.COMPLETED;
      activity.startedAt = new Date(now.getTime() - (3 - index) * ONE_HOUR_MS);
      activity.endedAt = new Date(now.getTime() - (2 - index) * ONE_HOUR_MS);
      activity.labourCount = 2;
      activity.labourHours = 4;
    } else {
      activity.status = TaskStatus.IN_PROGRESS;
      activity.startedAt = new Date(now.getTime() - ONE_HOUR_MS);
    }

    return activity;
  }

  /**
   * Pick a non-null user to own the demo tasks (createdBy is NOT NULL).
   * Prefers the supervisor, then the field user, then any user.
   */
  private async resolveCreator(em: EntityManager): Promise<User | null> {
    return (
      (await em.findOne(User, {
        username: SUPERVISOR_USERNAME,
        deletedAt: null,
      })) ??
      (await em.findOne(User, {
        username: FIELD_USER_USERNAME,
        deletedAt: null,
      })) ??
      (await em.findOne(User, { deletedAt: null }))
    );
  }
}
