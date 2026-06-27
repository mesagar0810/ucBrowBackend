import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/core';
import * as bcrypt from 'bcrypt';
import { User, UserStatus } from '../../modules/user/entities/user.entity';
import { Role } from '../../modules/role/entities/role.entity';
import { Permission } from '../../modules/permission/entities/permission.entity';
import { Farm } from '../../modules/farm/entities/farm.entity';
import { UnitOfMeasure } from '../../modules/farm/enums/unit-of-measure.enum';

export class InitialSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const SALT_ROUNDS = 12;

    console.log('Starting database seeding...');

    // Check if seeder has already run
    const existingAdmin = await em.findOne(User, { username: '25010' });
    if (existingAdmin) {
      console.log('Database already seeded. Skipping...');
      return;
    }

    // Create or fetch permissions
    console.log('Creating/fetching permissions...');
    const permissions: Record<string, Permission> = {};

    const permissionDefs = [
      {
        key: 'userRead',
        resource: 'users',
        action: 'read',
        desc: 'Read user information',
      },
      {
        key: 'userCreate',
        resource: 'users',
        action: 'create',
        desc: 'Create new users',
      },
      {
        key: 'userUpdate',
        resource: 'users',
        action: 'update',
        desc: 'Update user information',
      },
      {
        key: 'userDelete',
        resource: 'users',
        action: 'delete',
        desc: 'Delete users',
      },
      {
        key: 'userManage',
        resource: 'users',
        action: 'manage',
        desc: 'Full user management',
      },
      {
        key: 'farmRead',
        resource: 'farms',
        action: 'read',
        desc: 'Read farm information',
      },
      {
        key: 'farmCreate',
        resource: 'farms',
        action: 'create',
        desc: 'Create new farms',
      },
      {
        key: 'farmUpdate',
        resource: 'farms',
        action: 'update',
        desc: 'Update farm information',
      },
      {
        key: 'farmDelete',
        resource: 'farms',
        action: 'delete',
        desc: 'Delete farms',
      },
      {
        key: 'farmManage',
        resource: 'farms',
        action: 'manage',
        desc: 'Full farm management',
      },
      {
        key: 'plotRead',
        resource: 'plots',
        action: 'read',
        desc: 'Read plot information',
      },
      {
        key: 'plotCreate',
        resource: 'plots',
        action: 'create',
        desc: 'Create new plots',
      },
      {
        key: 'plotUpdate',
        resource: 'plots',
        action: 'update',
        desc: 'Update plot information',
      },
      {
        key: 'plotDelete',
        resource: 'plots',
        action: 'delete',
        desc: 'Delete plots',
      },
      {
        key: 'plotManage',
        resource: 'plots',
        action: 'manage',
        desc: 'Full plot management',
      },
      {
        key: 'taskRead',
        resource: 'tasks',
        action: 'read',
        desc: 'Read task information',
      },
      {
        key: 'taskCreate',
        resource: 'tasks',
        action: 'create',
        desc: 'Create new tasks',
      },
      {
        key: 'taskUpdate',
        resource: 'tasks',
        action: 'update',
        desc: 'Update task information',
      },
      {
        key: 'taskDelete',
        resource: 'tasks',
        action: 'delete',
        desc: 'Delete tasks',
      },
      {
        key: 'taskManage',
        resource: 'tasks',
        action: 'manage',
        desc: 'Full task management',
      },
      {
        key: 'cropPlanRead',
        resource: 'crop-plans',
        action: 'read',
        desc: 'Read crop plan information',
      },
      {
        key: 'cropPlanCreate',
        resource: 'crop-plans',
        action: 'create',
        desc: 'Create new crop plans',
      },
      {
        key: 'cropPlanUpdate',
        resource: 'crop-plans',
        action: 'update',
        desc: 'Update crop plan information',
      },
      {
        key: 'cropPlanDelete',
        resource: 'crop-plans',
        action: 'delete',
        desc: 'Delete crop plans',
      },
      {
        key: 'cropPlanManage',
        resource: 'crop-plans',
        action: 'manage',
        desc: 'Full crop plan management',
      },
      {
        key: 'proofRead',
        resource: 'proofs',
        action: 'read',
        desc: 'Read proof information',
      },
      {
        key: 'proofCreate',
        resource: 'proofs',
        action: 'create',
        desc: 'Create new proofs',
      },
      {
        key: 'proofUpdate',
        resource: 'proofs',
        action: 'update',
        desc: 'Update proof information',
      },
      {
        key: 'proofDelete',
        resource: 'proofs',
        action: 'delete',
        desc: 'Delete proofs',
      },
      {
        key: 'proofManage',
        resource: 'proofs',
        action: 'manage',
        desc: 'Full proof management',
      },
      {
        key: 'roleRead',
        resource: 'roles',
        action: 'read',
        desc: 'Read role information',
      },
      {
        key: 'roleCreate',
        resource: 'roles',
        action: 'create',
        desc: 'Create new roles',
      },
      {
        key: 'roleUpdate',
        resource: 'roles',
        action: 'update',
        desc: 'Update role information',
      },
      {
        key: 'roleDelete',
        resource: 'roles',
        action: 'delete',
        desc: 'Delete roles',
      },
      {
        key: 'roleManage',
        resource: 'roles',
        action: 'manage',
        desc: 'Full role management',
      },
    ];

    for (const def of permissionDefs) {
      let permission = await em.findOne(Permission, {
        resource: def.resource,
        action: def.action,
      });
      if (!permission) {
        permission = new Permission(def.resource, def.action, def.desc);
        em.persist(permission);
      }
      permissions[def.key] = permission;
    }

    await em.flush();
    console.log('Permissions created/fetched successfully!');

    // Create or fetch roles
    console.log('Creating/fetching roles...');

    // 1. Admin Role - Full access to everything
    let adminRole = await em.findOne(Role, { name: 'admin' });
    if (!adminRole) {
      adminRole = new Role('admin', 'Administrator with full system access');
      const allPermissions = Object.values(permissions);
      allPermissions.forEach((permission) =>
        adminRole!.permissions.add(permission),
      );
      em.persist(adminRole);
    }

    // 2. Field Manager Role - Manage farms, plots, tasks, and crop plans
    let fieldManagerRole = await em.findOne(Role, { name: 'field_manager' });
    if (!fieldManagerRole) {
      fieldManagerRole = new Role(
        'field_manager',
        'Field manager who oversees farm operations',
      );
      fieldManagerRole.permissions.add(
        permissions.farmRead,
        permissions.farmCreate,
        permissions.farmUpdate,
        permissions.farmManage,
        permissions.plotRead,
        permissions.plotCreate,
        permissions.plotUpdate,
        permissions.plotManage,
        permissions.taskRead,
        permissions.taskCreate,
        permissions.taskUpdate,
        permissions.taskDelete,
        permissions.taskManage,
        permissions.cropPlanRead,
        permissions.cropPlanCreate,
        permissions.cropPlanUpdate,
        permissions.cropPlanManage,
        permissions.proofRead,
        permissions.proofCreate,
        permissions.userRead,
      );
      em.persist(fieldManagerRole);
    }

    // 3. Planner Role - Create and manage crop plans and tasks
    let plannerRole = await em.findOne(Role, { name: 'planner' });
    if (!plannerRole) {
      plannerRole = new Role(
        'planner',
        'Planner who creates crop plans and schedules tasks',
      );
      plannerRole.permissions.add(
        permissions.farmRead,
        permissions.plotRead,
        permissions.taskRead,
        permissions.taskCreate,
        permissions.taskUpdate,
        permissions.cropPlanRead,
        permissions.cropPlanCreate,
        permissions.cropPlanUpdate,
        permissions.cropPlanManage,
        permissions.proofRead,
      );
      em.persist(plannerRole);
    }

    // 4. Field Supervisor Role - Execute and update tasks, view plans
    let fieldSupervisorRole = await em.findOne(Role, {
      name: 'field_supervisor',
    });
    if (!fieldSupervisorRole) {
      fieldSupervisorRole = new Role(
        'field_supervisor',
        'Field supervisor who executes tasks on the ground',
      );
      fieldSupervisorRole.permissions.add(
        permissions.farmRead,
        permissions.plotRead,
        permissions.taskRead,
        permissions.taskUpdate,
        permissions.cropPlanRead,
        permissions.proofRead,
        permissions.proofCreate,
        permissions.proofUpdate,
      );
      em.persist(fieldSupervisorRole);
    }

    await em.flush();
    console.log('Roles created/fetched successfully!');

    // Create Admin User
    console.log('Creating admin user...');
    const adminUser = new User(
      '25010',
      'shibashis@uncompromised.in',
      'Shibashis',
      'Sahoo',
      await bcrypt.hash('Admin@123456', SALT_ROUNDS),
    );
    adminUser.contactNo = '+917735944281';
    adminUser.status = UserStatus.ACTIVE;
    adminUser.isEmailVerified = true;
    adminUser.emailVerifiedAt = new Date();
    adminUser.roles.add(adminRole);

    await em.persistAndFlush(adminUser);
    console.log('Admin user created successfully!');

    // Create Farms
    console.log('Creating farms...');
    const farmNames = ['Kavita', 'Bloom', 'Bujra', 'Gattani', 'Sarai'];
    const farms: Farm[] = [];

    for (const farmName of farmNames) {
      let farm = await em.findOne(Farm, { name: farmName });
      if (!farm) {
        farm = new Farm(farmName);
        farm.locationAddress = 'udaipur rajasthan';
        farm.area = 12;
        farm.areaUnit = UnitOfMeasure.ACRE;
        farm.owner = adminUser;
        em.persist(farm);
        farms.push(farm);
      }
    }

    await em.flush();
    console.log(`Created ${farms.length} farms successfully!`);

    console.log('\n=== Seeding completed successfully! ===');
    console.log('Admin User Credentials:');
    console.log('  Username: 25010');
    console.log('  Email: shibashis@uncompromised.in');
    console.log('  Password: Admin@123456');
    console.log('  Phone: +917735944281');
    console.log(
      '\nRoles created: admin, field_manager, planner, field_supervisor',
    );
    console.log('\nFarms created:');
    farms.forEach((farm) => {
      console.log(
        `  - ${farm.name} (${farm.area} ${farm.areaUnit}, ${farm.locationAddress})`,
      );
    });
  }
}
