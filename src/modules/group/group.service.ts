import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { GroupRepository } from './repositories/group.repository';
import { Group } from './entities/group.entity';
import { GroupFarm } from './entities/group-farm.entity';
import { GroupSupervisor } from './entities/group-supervisor.entity';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { Farm } from '../farm/entities/farm.entity';
import { User } from '../user/entities/user.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class GroupService {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: GroupRepository,
    private readonly em: EntityManager,
  ) {}

  async create(createGroupDto: CreateGroupDto): Promise<Group> {
    const group = new Group(createGroupDto.name);
    if (createGroupDto.type) {
      group.type = createGroupDto.type;
    }
    await this.em.persistAndFlush(group);
    return group;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
    q?: string,
  ): Promise<{ data: Group[]; total: number; page: number; limit: number }> {
    const where: any = {};
    if (q) {
      where.name = { $ilike: `%${q}%` };
    }

    const [data, total] = await this.groupRepository.findAndCountWithOptions(
      where,
      {
        populate: ['farms.farm', 'supervisors.user'],
        limit,
        offset: (page - 1) * limit,
      },
      sort && order ? { sort, order } : undefined,
    );

    return { data, total, page, limit };
  }

  async findMyGroups(userId: string): Promise<Group[]> {
    const links = await this.em.find(
      GroupSupervisor,
      { user: userId },
      { populate: ['group', 'group.farms', 'group.farms.farm'] },
    );
    return links.map((link) => link.group);
  }

  async findOne(id: string): Promise<Group> {
    const group = await this.groupRepository.findOne(
      { id },
      { populate: ['farms.farm', 'supervisors.user'] },
    );

    if (!group) {
      throw new NotFoundException(`Group with ID ${id} not found`);
    }

    return group;
  }

  async update(id: string, updateGroupDto: UpdateGroupDto): Promise<Group> {
    const group = await this.findOne(id);

    if (updateGroupDto.name !== undefined) {
      group.name = updateGroupDto.name;
    }
    if (updateGroupDto.type !== undefined) {
      group.type = updateGroupDto.type;
    }

    await this.em.flush();
    return group;
  }

  async remove(id: string): Promise<void> {
    const group = await this.findOne(id);
    await this.em.removeAndFlush(group);
  }

  async assignFarms(id: string, farmIds: string[]): Promise<Group> {
    const group = await this.findOne(id);

    const farms = await this.em.find(Farm, { id: { $in: farmIds } });
    if (farms.length !== farmIds.length) {
      const found = new Set(farms.map((f) => f.id));
      const missing = farmIds.filter((farmId) => !found.has(farmId));
      throw new NotFoundException(`Farm(s) not found: ${missing.join(', ')}`);
    }

    const existing = await this.em.find(GroupFarm, {
      group,
      farm: { id: { $in: farmIds } },
    });
    const alreadyLinked = new Set(existing.map((link) => link.farm.id));

    for (const farm of farms) {
      if (!alreadyLinked.has(farm.id)) {
        this.em.persist(new GroupFarm(group, farm));
      }
    }

    await this.em.flush();
    return this.findOne(id);
  }

  async removeFarm(id: string, farmId: string): Promise<void> {
    const group = await this.findOne(id);
    const link = await this.em.findOne(GroupFarm, {
      group,
      farm: { id: farmId },
    });
    if (!link) {
      throw new NotFoundException(`Farm ${farmId} is not part of group ${id}`);
    }
    await this.em.removeAndFlush(link);
  }

  async assignSupervisors(id: string, userIds: string[]): Promise<Group> {
    const group = await this.findOne(id);

    const users = await this.em.find(
      User,
      { id: { $in: userIds } },
      { populate: ['roles'] },
    );
    if (users.length !== userIds.length) {
      const found = new Set(users.map((u) => u.id));
      const missing = userIds.filter((userId) => !found.has(userId));
      throw new NotFoundException(`User(s) not found: ${missing.join(', ')}`);
    }

    const notSupervisors = users.filter(
      (u) => !u.roles.getItems().some((r) => r.name === 'group_supervisor'),
    );
    if (notSupervisors.length > 0) {
      throw new BadRequestException(
        `User(s) must have the group_supervisor role: ${notSupervisors
          .map((u) => u.id)
          .join(', ')}`,
      );
    }

    const existing = await this.em.find(GroupSupervisor, {
      group,
      user: { id: { $in: userIds } },
    });
    const alreadyLinked = new Set(existing.map((link) => link.user.id));

    for (const user of users) {
      if (!alreadyLinked.has(user.id)) {
        this.em.persist(new GroupSupervisor(group, user));
      }
    }

    await this.em.flush();
    return this.findOne(id);
  }

  async removeSupervisor(id: string, userId: string): Promise<void> {
    const group = await this.findOne(id);
    const link = await this.em.findOne(GroupSupervisor, {
      group,
      user: { id: userId },
    });
    if (!link) {
      throw new NotFoundException(
        `User ${userId} is not a supervisor of group ${id}`,
      );
    }
    await this.em.removeAndFlush(link);
  }
}
