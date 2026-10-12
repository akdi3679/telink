import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const TYPES = ['certification', 'course', 'training', 'bootcamp'] as const;

export class CreateFormationDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsIn(TYPES as unknown as string[])
  type?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  issuer?: string;
}

export class UpdateFormationDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsIn(TYPES as unknown as string[])
  type?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  issuer?: string;
}