import { IsOptional, IsString, Length } from 'class-validator';

export class CreateAssociatedNameDto {
  @IsString()
  @Length(1, 60)
  label!: string;

  @IsString()
  @Length(1, 200)
  value!: string;
}

export class UpdateAssociatedNameDto {
  @IsOptional()
  @IsString()
  @Length(1, 60)
  label?: string;

  @IsOptional()
  @IsString()
  @Length(1, 200)
  value?: string;
}