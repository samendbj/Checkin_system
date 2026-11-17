import { Module } from '@nestjs/common';
import { FaceController } from './face.controller';
import { FaceService } from './face.service';
import { CompreFaceClient } from './compreface.client';
import { CheckinsModule } from '../checkins/checkins.module';

@Module({
  imports: [CheckinsModule],
  controllers: [FaceController],
  providers: [FaceService, CompreFaceClient],
  exports: [FaceService],
})
export class FaceModule {}
