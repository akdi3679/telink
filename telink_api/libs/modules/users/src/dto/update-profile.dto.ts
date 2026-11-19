import {
  IsArray,
  IsIn,
  IsOptional,
  IsEmail,
  IsString,
  Length,
  MaxLength,
  IsUrl,
  IsInt,
  IsNumber,
  IsDateString,
  Matches,
  Max,
  Min,
} from 'class-validator';

// Preset format: "preset:<category>:<id>" or "initials:auto".
// The client maps this string to a bundled asset. No uploads.
const PRESET_REGEX =
  /^(preset:[a-z0-9_-]{1,40}:[a-z0-9_-]{1,40}|initials:auto)$/;

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  firstName?: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  lastName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9_]{3,30}$/, {
    message:
      'username must be 3-30 characters, lowercase letters, digits, or underscores',
  })
  username?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  jobTitle?: string;

  @IsOptional()
  @IsString()
  @IsIn(['male', 'female', 'other', 'prefer_not_to_say'])
  sexe?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  headline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  availabilityStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  workTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  workCompany?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  photoUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  bannerUrl?: string;

  @IsOptional()
  @IsString()
  @Matches(PRESET_REGEX, {
    message:
      'photoPreset must match "preset:<category>:<id>" or "initials:auto"',
  })
  photoPreset?: string;

  @IsOptional()
  @IsString()
  @Matches(PRESET_REGEX, {
    message:
      'bannerPreset must match "preset:<category>:<id>" or "initials:auto"',
  })
  bannerPreset?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  supportNeeds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  supportOffers?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(168)
  timeOfWeek?: number;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, {
    message: 'displayPhone must be E.164 format (e.g. +21612345678)',
  })
  displayPhone?: string | null;

  @IsOptional()
  @IsString()
  @IsEmail()
  @MaxLength(200)
  displayEmail?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;
}