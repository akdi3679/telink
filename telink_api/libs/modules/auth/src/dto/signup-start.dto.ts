import { IsEmail, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class SignupStartDto {
  @IsString()
  @Matches(/^\+?[1-9]\d{6,14}$/, {
    message: 'Phone must be in E.164 format, e.g. +21612345678',
  })
  phone!: string;

  @IsEmail()
  email!: string;

  // Optional when POW_ENFORCED=false (dev / test). Required in production.
  @IsOptional()
  @IsUUID()
  challengeId?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{1,10}$/, {
    message: 'Solution must be a non-negative integer string',
  })
  solution?: string;
}