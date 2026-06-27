import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/core';
import { Permission } from '../../modules/permission/entities/permission.entity';
import { Role } from '../../modules/role/entities/role.entity';

type PermissionDef = {
  resource: string;
  action: string;
  description: string;
};

export class RbacSyncSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const permissionDefs = this.buildPermissionDefinitions();
    const permissionByIdentifier = new Map<string, Permission>();

    for (const def of permissionDefs) {
      let permission = await em.findOne(Permission, {
        resource: def.resource,
        action: def.action,
      });

      if (!permission) {
        permission = new Permission(def.resource, def.action, def.description);
        em.persist(permission);
      } else if (permission.description !== def.description) {
        permission.description = def.description;
      }

      permissionByIdentifier.set(`${def.resource}:${def.action}`, permission);
    }

    await em.flush();

    const roleDefinitions = this.buildRolePermissionDefinitions(
      Array.from(permissionByIdentifier.keys()),
    );

    for (const roleDef of roleDefinitions) {
      let role = await em.findOne(Role, { name: roleDef.name });

      if (!role) {
        role = new Role(roleDef.name, roleDef.description);
        em.persist(role);
      } else {
        role.description = roleDef.description;
      }

      const permissions = roleDef.permissionIdentifiers
        .map((identifier) => permissionByIdentifier.get(identifier))
        .filter((permission): permission is Permission => Boolean(permission));

      role.permissions.removeAll();
      for (const permission of permissions) {
        role.permissions.add(permission);
      }
    }

    await em.flush();
    console.log('RBAC permissions and role mappings synchronized.');
  }

  private buildPermissionDefinitions(): PermissionDef[] {
    const standardResources = [
      'users',
      'roles',
      'permissions',
      'farms',
      'plots',
      'groups',
      'crops',
      'crop-plans',
      'cultivations',
      'tasks',
      'task-categories',
      'activities',
      'inputs',
      'equipment',
      'competencies',
      'swi',
      'pop',
      'integrations',
      'uploads',
      'app-config',
      'audit-logs',
      'changelogs',
    ];

    const permissionDefs: PermissionDef[] = [];

    for (const resource of standardResources) {
      permissionDefs.push(
        {
          resource,
          action: 'read',
          description: `Read ${resource}`,
        },
        {
          resource,
          action: 'create',
          description: `Create ${resource}`,
        },
        {
          resource,
          action: 'update',
          description: `Update ${resource}`,
        },
        {
          resource,
          action: 'delete',
          description: `Delete ${resource}`,
        },
        {
          resource,
          action: 'manage',
          description: `Manage ${resource}`,
        },
      );
    }

    permissionDefs.push(
      {
        resource: 'tasks',
        action: 'assign',
        description: 'Assign tasks to users',
      },
      {
        resource: 'tasks',
        action: 'upload_csv',
        description: 'Upload task CSV',
      },
      {
        resource: 'swi',
        action: 'publish',
        description: 'Publish SWI documents',
      },
      {
        resource: 'pop',
        action: 'publish',
        description: 'Publish POP documents',
      },
      {
        resource: 'sensor-assets',
        action: 'read',
        description: 'Read sensor assets',
      },
      {
        resource: 'sensor-assets',
        action: 'create',
        description: 'Create sensor assets',
      },
      {
        resource: 'sensor-assets',
        action: 'update',
        description: 'Update sensor assets',
      },
      {
        resource: 'sensor-assets',
        action: 'delete',
        description: 'Delete sensor assets',
      },
      {
        resource: 'sensor-assets',
        action: 'manage',
        description: 'Manage sensor assets',
      },
      {
        resource: 'sensor-asset-types',
        action: 'read',
        description: 'Read sensor asset types',
      },
      {
        resource: 'sensor-asset-types',
        action: 'create',
        description: 'Create sensor asset types',
      },
      {
        resource: 'sensor-asset-types',
        action: 'update',
        description: 'Update sensor asset types',
      },
      {
        resource: 'sensor-asset-types',
        action: 'delete',
        description: 'Delete sensor asset types',
      },
      {
        resource: 'sensor-asset-types',
        action: 'manage',
        description: 'Manage sensor asset types',
      },
      {
        resource: 'sensor-asset-assignments',
        action: 'read',
        description: 'Read sensor asset assignments',
      },
      {
        resource: 'sensor-asset-assignments',
        action: 'create',
        description: 'Create sensor asset assignments',
      },
      {
        resource: 'sensor-asset-assignments',
        action: 'update',
        description: 'Update sensor asset assignments',
      },
      {
        resource: 'sensor-asset-assignments',
        action: 'delete',
        description: 'Delete sensor asset assignments',
      },
      {
        resource: 'sensor-asset-assignments',
        action: 'manage',
        description: 'Manage sensor asset assignments',
      },
      {
        resource: 'sensor-observations',
        action: 'read',
        description: 'Read sensor observations',
      },
      {
        resource: 'sensor-observations',
        action: 'create',
        description: 'Create sensor observations',
      },
      {
        resource: 'sensor-observations',
        action: 'update',
        description: 'Update sensor observations',
      },
      {
        resource: 'sensor-observations',
        action: 'delete',
        description: 'Delete sensor observations',
      },
      {
        resource: 'sensor-observations',
        action: 'manage',
        description: 'Manage sensor observations',
      },
      {
        resource: 'sensor-observations',
        action: 'ingest',
        description: 'Ingest sensor observations',
      },
      {
        resource: 'sensor-forecasts',
        action: 'read',
        description: 'Read sensor forecasts',
      },
      {
        resource: 'sensor-forecasts',
        action: 'run',
        description: 'Run sensor forecast jobs',
      },
      {
        resource: 'sensor-data-streams',
        action: 'read',
        description: 'Read sensor data streams',
      },
      {
        resource: 'sensor-data-streams',
        action: 'create',
        description: 'Create sensor data streams',
      },
      {
        resource: 'sensor-data-streams',
        action: 'update',
        description: 'Update sensor data streams',
      },
      {
        resource: 'sensor-data-streams',
        action: 'delete',
        description: 'Delete sensor data streams',
      },
      {
        resource: 'sensor-data-streams',
        action: 'manage',
        description: 'Manage sensor data streams',
      },
      {
        resource: 'sensor-data-source-types',
        action: 'read',
        description: 'Read sensor data source types',
      },
      {
        resource: 'sensor-data-source-types',
        action: 'create',
        description: 'Create sensor data source types',
      },
      {
        resource: 'sensor-data-source-types',
        action: 'update',
        description: 'Update sensor data source types',
      },
      {
        resource: 'sensor-data-source-types',
        action: 'delete',
        description: 'Delete sensor data source types',
      },
      {
        resource: 'sensor-data-source-types',
        action: 'manage',
        description: 'Manage sensor data source types',
      },
      {
        resource: 'sensor-onboarding-templates',
        action: 'read',
        description: 'Read sensor onboarding templates',
      },
      {
        resource: 'sensor-onboarding-templates',
        action: 'create',
        description: 'Create sensor onboarding templates',
      },
      {
        resource: 'sensor-onboarding-templates',
        action: 'update',
        description: 'Update sensor onboarding templates',
      },
      {
        resource: 'sensor-onboarding-templates',
        action: 'delete',
        description: 'Delete sensor onboarding templates',
      },
      {
        resource: 'sensor-onboarding-templates',
        action: 'manage',
        description: 'Manage sensor onboarding templates',
      },
    );

    return permissionDefs;
  }

  private buildRolePermissionDefinitions(allPermissionIds: string[]) {
    const all = new Set(allPermissionIds);
    const ids = (...permissionIds: string[]) =>
      permissionIds.filter((permissionId) => all.has(permissionId));

    const managerPermissionIds = ids(
      'users:read',
      'farms:read',
      'farms:create',
      'farms:update',
      'farms:delete',
      'farms:manage',
      'plots:read',
      'plots:create',
      'plots:update',
      'plots:delete',
      'plots:manage',
      'crops:read',
      'crops:create',
      'crops:update',
      'tasks:read',
      'tasks:create',
      'tasks:update',
      'tasks:delete',
      'tasks:manage',
      'tasks:assign',
      'tasks:upload_csv',
      'task-categories:read',
      'task-categories:create',
      'task-categories:update',
      'activities:read',
      'activities:create',
      'activities:update',
      'activities:delete',
      'activities:manage',
      'crop-plans:read',
      'crop-plans:create',
      'crop-plans:update',
      'crop-plans:delete',
      'crop-plans:manage',
      'cultivations:read',
      'cultivations:create',
      'cultivations:update',
      'cultivations:delete',
      'inputs:read',
      'inputs:create',
      'inputs:update',
      'inputs:delete',
      'equipment:read',
      'equipment:create',
      'equipment:update',
      'equipment:delete',
      'competencies:read',
      'competencies:create',
      'competencies:update',
      'swi:read',
      'swi:update',
      'pop:read',
      'pop:update',
      'sensor-assets:read',
      'sensor-observations:read',
      'sensor-forecasts:read',
      'sensor-forecasts:run',
      'integrations:read',
      'integrations:update',
      'uploads:create',
      'uploads:read',
      'audit-logs:read',
      'changelogs:read',
    );

    const plannerPermissionIds = ids(
      'users:read',
      'farms:read',
      'plots:read',
      'crops:read',
      'tasks:read',
      'tasks:create',
      'tasks:update',
      'tasks:upload_csv',
      'task-categories:read',
      'crop-plans:read',
      'crop-plans:create',
      'crop-plans:update',
      'crop-plans:manage',
      'cultivations:read',
      'cultivations:create',
      'cultivations:update',
      'activities:read',
      'swi:read',
      'swi:create',
      'swi:update',
      'swi:publish',
      'pop:read',
      'pop:create',
      'pop:update',
      'pop:publish',
      'sensor-assets:read',
      'sensor-observations:read',
      'sensor-forecasts:read',
      'uploads:create',
      'uploads:read',
      'changelogs:read',
    );

    const supervisorPermissionIds = ids(
      'farms:read',
      'plots:read',
      'tasks:read',
      'tasks:update',
      'task-categories:read',
      'activities:read',
      'activities:create',
      'activities:update',
      'crop-plans:read',
      'cultivations:read',
      'swi:read',
      'pop:read',
      'sensor-observations:read',
      'sensor-observations:create',
      'uploads:create',
      'uploads:read',
    );

    const groupSupervisorPermissionIds = ids('groups:read');

    return [
      {
        name: 'admin',
        description: 'Administrator with full system access',
        permissionIdentifiers: Array.from(all),
      },
      {
        name: 'field_manager',
        description: 'Field manager for operational control',
        permissionIdentifiers: managerPermissionIds,
      },
      {
        name: 'planner',
        description: 'Planner for schedule and plan management',
        permissionIdentifiers: plannerPermissionIds,
      },
      {
        name: 'field_supervisor',
        description: 'Field supervisor for execution workflows',
        permissionIdentifiers: supervisorPermissionIds,
      },
      {
        name: 'group_supervisor',
        description: 'Group supervisor with read access to assigned groups',
        permissionIdentifiers: groupSupervisorPermissionIds,
      },
    ];
  }
}
