import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { TaskCategoryRepository } from './repositories/task-category.repository';
import { TaskCategory } from './entities/task-category.entity';
import { CreateTaskCategoryDto } from './dto/create-task-category.dto';
import { UpdateTaskCategoryDto } from './dto/update-task-category.dto';

@Injectable()
export class TaskCategoryService {
  constructor(
    @InjectRepository(TaskCategory)
    private readonly taskCategoryRepository: TaskCategoryRepository,
    private readonly em: EntityManager,
  ) {}

  async create(
    createTaskCategoryDto: CreateTaskCategoryDto,
  ): Promise<TaskCategory> {
    const taskCategory = new TaskCategory(createTaskCategoryDto.name);

    Object.assign(taskCategory, {
      description: createTaskCategoryDto.description,
      requiredEntities: createTaskCategoryDto.requiredEntities,
    });

    await this.em.persistAndFlush(taskCategory);
    return taskCategory;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    q?: string,
  ): Promise<{
    data: TaskCategory[];
    total: number;
    page: number;
    limit: number;
  }> {
    const where: any = {};
    if (q) {
      where.$or = [{ name: { $ilike: `%${q}%` } }];
    }

    const [data, total] = await this.taskCategoryRepository.findAndCount(
      where,
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<TaskCategory> {
    const taskCategory = await this.taskCategoryRepository.findOne({ id });

    if (!taskCategory) {
      throw new NotFoundException(`Task Category with ID ${id} not found`);
    }

    return taskCategory;
  }

  async update(
    id: string,
    updateTaskCategoryDto: UpdateTaskCategoryDto,
  ): Promise<TaskCategory> {
    const taskCategory = await this.findOne(id);

    Object.assign(taskCategory, updateTaskCategoryDto);

    await this.em.flush();
    return taskCategory;
  }

  async remove(id: string): Promise<void> {
    const taskCategory = await this.findOne(id);
    await this.em.removeAndFlush(taskCategory);
  }
}
