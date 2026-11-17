import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateParticipantDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsString()
  @Matches(/^[0-9]{6,15}$/, {
    message: 'Phone must be 6-15 digits.',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  activityId: string;
}
