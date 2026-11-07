import { SetMetadata } from '@nestjs/common';

/**
 * Marks a route as accessible even when the user's profile is incomplete.
 * The JwtAuthGuard enforces `profileCompleted !== false` on every other route,
 * except a small built-in path allowlist (auth, health, oidc, avatar, profile-read).
 */
export const SKIP_PROFILE_CHECK_KEY = 'skipProfileCheck';
export const SkipProfileCheck = () =>
  SetMetadata(SKIP_PROFILE_CHECK_KEY, true);
