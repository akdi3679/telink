import { IsString, IsUUID, Length, Matches } from 'class-validator';

/**
 * Verifies the email code and returns a short-lived signup token.
 * The client MUST send the same `x-device-id` header used at signup/start.
 */
export class SignupVerifyCodeDto {
  @IsUUID()
  signupId!: string;

  @IsString()
  @Length(6, 6)
  @Matches(/^[0-9]{6}$/)
  code!: string;
}