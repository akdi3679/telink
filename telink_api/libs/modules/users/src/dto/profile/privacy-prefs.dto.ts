import { IsBoolean, IsIn, IsOptional } from 'class-validator';

const VISIBILITY = ['everyone', 'connections', 'nobody'] as const;

export class UpdatePrivacyPrefsDto {
  @IsOptional()
  @IsBoolean()
  showPhone?: boolean;

  @IsOptional()
  @IsBoolean()
  showEmail?: boolean;

  @IsOptional()
  @IsBoolean()
  showLocation?: boolean;

  @IsOptional()
  @IsBoolean()
  showOnlineStatus?: boolean;

  @IsOptional()
  @IsBoolean()
  showVisitorCount?: boolean;

  @IsOptional()
  @IsIn(VISIBILITY as unknown as string[])
  allowMessagesFrom?: string;

  @IsOptional()
  @IsIn(VISIBILITY as unknown as string[])
  allowFollowsFrom?: string;
}