import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const SERVICE_TYPES = ['volunteer', 'paid', 'other'] as const;

export class CreateServiceDto {
  @IsString()
  @Length(1, 120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  timeFrom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  timeTo?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  limitations?: string[];

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1_000_000)
  price?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsString()
  @IsIn(SERVICE_TYPES as unknown as string[])
  serviceType!: string;
}

export class UpdateServiceDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  timeFrom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  timeTo?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  limitations?: string[];

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1_000_000)
  price?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @IsString()
  @IsIn(SERVICE_TYPES as unknown as string[])
  serviceType?: string;
}