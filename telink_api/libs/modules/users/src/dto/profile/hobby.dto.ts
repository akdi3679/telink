import { IsOptional, IsString, Length } from 'class-validator';

export class CreateHobbyDto {
  @IsString()
  @Length(1, 60)
  name!: string;
}

export class UpdateHobbyDto {
  @IsOptional()
  @IsString()
  @Length(1, 60)
  name?: string;
}