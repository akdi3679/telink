import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;

export class CreateSkillDto {
  @IsString()
  @Length(1, 80)
  name!: string;

  @IsOptional()
  @IsIn(LEVELS as unknown as string[])
  level?: string;
}

export class UpdateSkillDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string;

  @IsOptional()
  @IsIn(LEVELS as unknown as string[])
  level?: string;
}