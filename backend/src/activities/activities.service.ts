import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateActivityDto } from './dto/create-activity.dto';

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const activities = await this.prisma.activity.findMany({
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { participants: true } } },
    });

    return activities.map((a) => ({
      id: a.id,
      title: a.title,
      time: a.time,
      host: a.host,
      room: a.room,
      enrolledCount: a._count.participants,
    }));
  }

  async create(dto: CreateActivityDto) {
    return this.prisma.activity.create({ data: dto });
  }

  async remove(id: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id } });
    if (!activity) {
      throw new NotFoundException('Session not found.');
    }
    await this.prisma.activity.delete({ where: { id } });
    return { success: true };
  }
}
