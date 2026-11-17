import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CheckinsService } from '../checkins/checkins.service';
import { CompreFaceClient } from './compreface.client';
import { EnrollFaceDto, FaceCheckInDto } from './dto/face.dto';

const NOT_RECOGNIZED_MSG =
  "We couldn't recognize your face. Please try again, or use the other check-in method.";

@Injectable()
export class FaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly compreface: CompreFaceClient,
    private readonly checkins: CheckinsService,
  ) {}

  status() {
    return { enabled: this.compreface.enabled };
  }

  // Admin: which phones/IDs have a face enrolled
  async listEnrolled() {
    const rows = await this.prisma.faceEnrollment.findMany({
      select: { phone: true },
    });
    return rows.map((r) => r.phone);
  }

  // Admin: enroll (or add another photo for) a participant's face
  async enroll(dto: EnrollFaceDto) {
    const participant = await this.prisma.participant.findFirst({
      where: { phone: dto.phone },
    });
    if (!participant) {
      throw new NotFoundException(
        'No participant with this ID/phone. Register them first.',
      );
    }

    await this.compreface.addFace(dto.phone, dto.image);

    await this.prisma.faceEnrollment.upsert({
      where: { phone: dto.phone },
      create: { phone: dto.phone },
      update: {},
    });

    return { success: true, phone: dto.phone };
  }

  // Admin: delete a person's face data completely
  async remove(phone: string) {
    await this.compreface.deleteSubject(phone);
    await this.prisma.faceEnrollment.deleteMany({ where: { phone } });
    return { success: true };
  }

  // Erases face data for a phone only if one is enrolled (no-op otherwise)
  async removeIfEnrolled(phone: string) {
    const enrolled = await this.prisma.faceEnrollment.findUnique({
      where: { phone },
    });
    if (!enrolled) return;
    await this.remove(phone);
  }

  // Public kiosk: identify by face, then perform a normal check-in
  async checkIn(dto: FaceCheckInDto) {
    const match = await this.compreface.recognize(dto.image);

    if (!match || match.similarity < this.compreface.threshold) {
      throw new ForbiddenException(NOT_RECOGNIZED_MSG);
    }

    const enrolled = await this.prisma.faceEnrollment.findUnique({
      where: { phone: match.subject },
    });
    if (!enrolled) {
      throw new ForbiddenException(NOT_RECOGNIZED_MSG);
    }

    return this.checkins.checkIn(
      { phone: match.subject, activityId: dto.activityId },
      'face',
    );
  }
}
