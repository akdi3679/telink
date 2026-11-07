import { IsString, Length, MaxLength } from 'class-validator';

/**
 * Fills the required profile fields after signup.
 *
 * - `role` is validated against `role_catalog.key` inside ProfileService.
 * - `jobTitle` is validated against `job_titles.preferred` inside ProfileService.
 * No free-text is accepted for either field — the server is the authority,
 * the client only does local search for UX.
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
  role!: string;

  @IsString()
  @MaxLength(120)
  jobTitle!: string;
}