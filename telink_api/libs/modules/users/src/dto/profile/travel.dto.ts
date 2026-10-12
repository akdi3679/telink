import {
  IsInt,
  IsString,
  Length,
  Max,
  Min,
  IsOptional,
} from 'class-validator';

export class CreateTravelDto {
  @IsString()
  @Length(2, 2)
  country!: string;

  @IsInt()
  @Min(1900)
  @Max(2100)
  year!: number;
}

export class UpdateTravelDto {
  @IsOptional()
  @IsString()
  @Length(2, 2)
  country?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;
}