import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { CheckinsService } from './checkins.service';
import { CreateCheckInDto } from './dto/create-checkin.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('checkins')
export class CheckinsController {
  constructor(private readonly checkinsService: CheckinsService) {}

  // Public: the visitor kiosk calls this after entering their ID
  @Post()
  checkIn(@Body() dto: CreateCheckInDto) {
    return this.checkinsService.checkIn(dto);
  }

  // Admin only
  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.checkinsService.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Get('stats')
  stats() {
    return this.checkinsService.stats();
  }

  @UseGuards(JwtAuthGuard)
  @Delete()
  clearAll() {
    return this.checkinsService.clearAll();
  }
}
