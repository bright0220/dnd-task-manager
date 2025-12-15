import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ReorderTaskDto } from './dto/reorder-task.dto';
import { rankBetween, rebalanceRanks } from '../lib/lexorank';
import { Task } from '@prisma/client';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string) {
    return this.prisma.task.findMany({
      where: { userId },
      orderBy: { rank: 'asc' },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    const last = await this.prisma.task.findFirst({
      where: { userId },
      orderBy: { rank: 'desc' },
    });
    const { rank } = rankBetween(last?.rank, undefined);
    return this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status ?? 'TODO',
        userId,
        rank: rank!,
      },
    });
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    await this.assertOwnership(userId, taskId);
    return this.prisma.task.update({
      where: { id: taskId },
      data: dto,
    });
  }

  async delete(userId: string, taskId: string) {
    await this.assertOwnership(userId, taskId);
    await this.prisma.task.delete({ where: { id: taskId } });
    return { success: true };
  }

  async reorder(userId: string, taskId: string, dto: ReorderTaskDto) {
    await this.assertOwnership(userId, taskId);
    if (dto.afterId && dto.afterId === taskId) {
      throw new BadRequestException('afterId cannot equal taskId');
    }
    if (dto.beforeId && dto.beforeId === taskId) {
      throw new BadRequestException('beforeId cannot equal taskId');
    }

    const [afterTask, beforeTask] = await Promise.all([
      dto.afterId
        ? this.prisma.task.findUnique({ where: { id: dto.afterId } })
        : null,
      dto.beforeId
        ? this.prisma.task.findUnique({ where: { id: dto.beforeId } })
        : null,
    ]);

    if (afterTask && afterTask.userId !== userId) {
      throw new BadRequestException('afterId does not belong to user');
    }
    if (beforeTask && beforeTask.userId !== userId) {
      throw new BadRequestException('beforeId does not belong to user');
    }

    const prevRank = afterTask?.rank;
    const nextRank = beforeTask?.rank;

    const { rank, needsRebalance } = rankBetween(prevRank, nextRank);
    if (!needsRebalance && rank) {
      return this.prisma.task.update({
        where: { id: taskId },
        data: { rank },
      });
    }

    return this.rebalanceAndPlace(userId, taskId, dto);
  }

  private async rebalanceAndPlace(userId: string, taskId: string, dto: ReorderTaskDto) {
    const tasks = await this.prisma.task.findMany({
      where: { userId },
      orderBy: { rank: 'asc' },
    });
    const orderedIds = this.buildNewOrder(tasks, taskId, dto);
    const updates = rebalanceRanks(orderedIds);
    await this.prisma.$transaction(
      updates.map((u) =>
        this.prisma.task.update({
          where: { id: u.id },
          data: { rank: u.rank },
        }),
      ),
    );
    return this.prisma.task.findUnique({ where: { id: taskId } });
  }

  private buildNewOrder(tasks: Task[], taskId: string, dto: ReorderTaskDto): string[] {
    const ids = tasks.map((t) => t.id).filter((id) => id !== taskId);

    let insertIndex = ids.length; // default end
    if (dto.beforeId) {
      const idx = ids.indexOf(dto.beforeId);
      insertIndex = idx >= 0 ? idx : ids.length;
    } else if (dto.afterId) {
      const idx = ids.indexOf(dto.afterId);
      insertIndex = idx >= 0 ? idx + 1 : ids.length;
    }

    ids.splice(insertIndex, 0, taskId);
    return ids;
  }

  private async assertOwnership(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task || task.userId !== userId) {
      throw new NotFoundException('Task not found');
    }
  }
}

