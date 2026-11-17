import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateCheckInDto {
  @IsString()
  @Matches(/^[0-9]{6,15}$/, {
    message: 'Phone must be 6-15 digits.',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  activityId: string;
}
