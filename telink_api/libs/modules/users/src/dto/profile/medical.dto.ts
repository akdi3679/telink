import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * UpdateMedicalDto — the plaintext shape the client sends.
 *
 * Server encrypts every string field with AES-256-GCM before writing to
 * the database. On read, it decrypts. The client never sees ciphertext.
 *
 * `blood`, `weight`, `height` are strings because the underlying storage
 * columns are encrypted text. Client sends e.g. "O+", "70", "175".
 */
export class UpdateMedicalDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  problem?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  allergies?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  treatment?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  blood?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  weight?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  height?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  emergencyContactName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  emergencyContactPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  emergencyContactRelation?: string;

  @IsOptional()
  @IsBoolean()
  organDonor?: boolean;
}