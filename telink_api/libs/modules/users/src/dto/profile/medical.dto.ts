import {
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

const VIS = ['public', 'private'] as const;

export class MedicalVisibilityDto {
  @IsOptional()
  @IsIn(VIS as unknown as string[])
  blood?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  organDonor?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  allergies?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  emergencyName?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  emergencyPhone?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  emergencyRelation?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  weight?: string;

  @IsOptional()
  @IsIn(VIS as unknown as string[])
  height?: string;
}

export class UpdateMedicalDto {
  @IsOptional() @IsString() @MaxLength(2000)
  problem?: string;

  @IsOptional() @IsString() @MaxLength(2000)
  note?: string;

  @IsOptional() @IsString() @MaxLength(500)
  allergies?: string;

  @IsOptional() @IsString() @MaxLength(500)
  treatment?: string;

  @IsOptional() @IsString() @MaxLength(10)
  blood?: string;

  @IsOptional() @IsString() @MaxLength(20)
  weight?: string;

  @IsOptional() @IsString() @MaxLength(20)
  height?: string;

  @IsOptional() @IsString() @MaxLength(200)
  emergencyContactName?: string;

  @IsOptional() @IsString() @MaxLength(30)
  emergencyContactPhone?: string;

  @IsOptional() @IsString() @MaxLength(60)
  emergencyContactRelation?: string;

  @IsOptional() @IsBoolean()
  organDonor?: boolean;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => MedicalVisibilityDto)
  visibility?: MedicalVisibilityDto;
}