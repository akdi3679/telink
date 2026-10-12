import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCallSmsPrefsDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  callSound?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  smsSound?: string;

  @IsOptional()
  @IsBoolean()
  instantMessage?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  customRingtone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  customSmsTone?: string;
}