import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateExperienceDto {
  @IsString()
  @Length(1, 120)
  jobTitle!: string;

  @IsString()
  @Length(1, 200)
  companyName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsBoolean()
  currentlyWorking?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  companyWebsite?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(168)
  hoursPerWeek?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @IsIn(['employee', 'freelancer', 'entrepreneur', 'investor'])
  @MaxLength(40)
  role?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsNumber()
  hourlyRate?: number;

  @IsOptional()
  @IsString()
  @IsIn(['TND', 'EUR', 'USD', 'GBP', 'MAD', 'DZD'])
  currency?: string;
}

export class UpdateExperienceDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  jobTitle?: string;

  @IsOptional()
  @IsString()
  @Length(1, 200)
  companyName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsBoolean()
  currentlyWorking?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  companyWebsite?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(168)
  hoursPerWeek?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @IsIn(['employee', 'freelancer', 'entrepreneur', 'investor'])
  @MaxLength(40)
  role?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsNumber()
  hourlyRate?: number;

  @IsOptional()
  @IsString()
  @IsIn(['TND', 'EUR', 'USD', 'GBP', 'MAD', 'DZD'])
  currency?: string;
}
