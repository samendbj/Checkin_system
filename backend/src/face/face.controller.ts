import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FaceService } from './face.service';
import { EnrollFaceDto, FaceCheckInDto } from './dto/face.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('face')
export class FaceController {
  constructor(private readonly faceService: FaceService) {}

  // Public: lets the kiosk know whether to show the face check-in option
  @Get('status')
  status() {
    return this.faceService.status();
  }

  // Public: visitor checks in by face
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('checkin')
  checkIn(@Body() dto: FaceCheckInDto) {
    return this.faceService.checkIn(dto);
  }

  // ---- Admin only ----
  @UseGuards(JwtAuthGuard)
  @Get('enrolled')
  enrolled() {
    return this.faceService.listEnrolled();
  }

  @UseGuards(JwtAuthGuard)
  @Post('enroll')
  enroll(@Body() dto: EnrollFaceDto) {
    return this.faceService.enroll(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':phone')
  remove(@Param('phone') phone: string) {
    return this.faceService.remove(phone);
  }
}
