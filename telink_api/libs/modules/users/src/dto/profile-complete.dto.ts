import { IsString, Length, MaxLength } from 'class-validator';

/**
 * Fills in the required profile fields after signup. Role and jobTitle
 * are validated against the DB (role_catalog / job_titles) inside
 * ProfileService — no free-text allowed.
 */
export class ProfileCompleteDto {
  @IsString()
  @Length(1, 80)
  firstName!: string;

  @IsString()
  @Length(1, 80)
  lastName!: string;

  @IsString()
  @MaxLength(40)
  role!: string; // must match an active key in role_catalog

  @IsString()
  @MaxLength(120)
  jobTitle!: string; // must match a preferred label in job_titles
}