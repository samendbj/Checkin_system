import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateParticipantDto } from './dto/create-participant.dto';
import { FaceService } from '../face/face.service';

@Injectable()
export class ParticipantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly face: FaceService,
  ) {}

  async findAll() {
    return this.prisma.participant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { activity: { select: { title: true } } },
    });
  }

  async create(dto: CreateParticipantDto) {
    const activity = await this.prisma.activity.findUnique({
      where: { id: dto.activityId },
    });
    if (!activity) {
      throw new NotFoundException('Selected session does not exist.');
    }

    const existing = await this.prisma.participant.findUnique({
      where: {
        phone_activityId: { phone: dto.phone, activityId: dto.activityId },
      },
    });
    if (existing) {
      throw new ConflictException(
        'This phone number is already enrolled in this session.',
      );
    }

    return this.prisma.participant.create({ data: dto });
  }

  async remove(id: string) {
    const participant = await this.prisma.participant.findUnique({
      where: { id },
    });
    if (!participant) {
      throw new NotFoundException('Participant not found.');
    }

    // If this is the person's last enrollment, erase their face data first.
    // Done before deleting the row so that a failure (e.g. CompreFace offline)
    // leaves everything intact and the admin can simply retry.
    const others = await this.prisma.participant.count({
      where: { phone: participant.phone, id: { not: id } },
    });
    if (others === 0) {
      await this.face.removeIfEnrolled(participant.phone);
    }

    await this.prisma.participant.delete({ where: { id } });
    return { success: true };
  }

  // Used by the admin "Participant Search" panel
  async findByPhone(phone: string) {
    const records = await this.prisma.participant.findMany({
      where: { phone },
      include: { activity: { select: { title: true } } },
    });

    if (records.length === 0) {
      throw new NotFoundException('User does not exist.');
    }

    const logs = await this.prisma.checkIn.findMany({
      where: { phone },
      orderBy: { createdAt: 'desc' },
    });

    return {
      name: records[0].name,
      phone,
      enrolledSessions: records.map((r) => r.activity.title),
      totalAttendance: logs.length,
      logs,
    };
  }
}
