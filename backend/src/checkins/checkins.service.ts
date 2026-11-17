import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCheckInDto } from './dto/create-checkin.dto';
import { getRecommendations } from '../common/recommendations';

@Injectable()
export class CheckinsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- Public visitor kiosk flow ----
  async checkIn(dto: CreateCheckInDto, method: 'id' | 'face' = 'id') {
    const activity = await this.prisma.activity.findUnique({
      where: { id: dto.activityId },
    });
    if (!activity) {
      throw new ForbiddenException('Selected session no longer exists.');
    }

    const anyRecord = await this.prisma.participant.findFirst({
      where: { phone: dto.phone },
    });
    if (!anyRecord) {
      throw new ForbiddenException('Access Denied: Unregistered visitor ID');
    }

    const enrolled = await this.prisma.participant.findUnique({
      where: {
        phone_activityId: { phone: dto.phone, activityId: dto.activityId },
      },
    });
    if (!enrolled) {
      throw new ForbiddenException(
        `Access Denied: You are not registered for "${activity.title}".`,
      );
    }

    await this.prisma.checkIn.create({
      data: {
        name: enrolled.name,
        phone: dto.phone,
        activityId: activity.id,
        activityTitle: activity.title,
        method,
      },
    });

    const myLogs = await this.prisma.checkIn.findMany({
      where: { phone: dto.phone },
      orderBy: { createdAt: 'desc' },
    });

    const attendedTitles = Array.from(
      new Set(myLogs.map((l) => l.activityTitle)),
    );

    return {
      name: enrolled.name,
      activityTitle: activity.title,
      totalVisits: myLogs.length,
      lastVisitedDate: myLogs.length > 1 ? myLogs[1].createdAt : null,
      recommendations: getRecommendations(attendedTitles),
    };
  }

  // ---- Admin: raw logs ----
  async findAll() {
    return this.prisma.checkIn.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async clearAll() {
    await this.prisma.checkIn.deleteMany({});
    return { success: true };
  }

  // ---- Admin: analytics for the charts panel ----
  async stats() {
    const logs = await this.prisma.checkIn.findMany();

    const dayCounts: Record<string, number> = {
      Monday: 0,
      Tuesday: 0,
      Wednesday: 0,
      Thursday: 0,
      Friday: 0,
      Saturday: 0,
      Sunday: 0,
    };
    const hourCounts: Record<string, number> = {};
    const activityCounts: Record<string, number> = {};

    logs.forEach((log) => {
      const date = new Date(log.createdAt);
      const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
      if (dayCounts[dayName] !== undefined) dayCounts[dayName]++;

      const hourLabel = `${date.getHours()}:00`;
      hourCounts[hourLabel] = (hourCounts[hourLabel] || 0) + 1;

      activityCounts[log.activityTitle] =
        (activityCounts[log.activityTitle] || 0) + 1;
    });

    return { dayCounts, hourCounts, activityCounts };
  }
}
