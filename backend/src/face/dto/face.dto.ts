import {
  Equals,
  IsBoolean,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

// ~10 MB of base64 text; the frontend downsizes photos well below this
const MAX_IMAGE_CHARS = 10 * 1024 * 1024;

export class EnrollFaceDto {
  @IsString()
  @Matches(/^[0-9]{6,15}$/, {
    message: 'Phone must be 6-15 digits.',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_IMAGE_CHARS)
  image: string;

  @IsBoolean()
  @Equals(true, {
    message: 'Consent is required before a face can be enrolled.',
  })
  consent: boolean;
}

export class FaceCheckInDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_IMAGE_CHARS)
  image: string;

  @IsString()
  @IsNotEmpty()
  activityId: string;
}
