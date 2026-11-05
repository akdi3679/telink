import { IsString, MinLength, MaxLength } from 'class-validator';

export class InteractCompleteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  identifier!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password!: string;
}
