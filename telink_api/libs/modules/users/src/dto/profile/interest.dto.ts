import { IsOptional, IsString, Length } from 'class-validator';

export class CreateInterestDto {
  @IsString()
  @Length(1, 60)
  name!: string;
}

export class UpdateInterestDto {
  @IsOptional()
  @IsString()
  @Length(1, 60)
  name?: string;
}