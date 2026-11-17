import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateActivityDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  time: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  host: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  room: string;
}
