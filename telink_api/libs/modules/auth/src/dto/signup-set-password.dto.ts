import { IsString, Matches } from 'class-validator';

/**
 * Second step of signup: takes the signupToken from verify-code and
 * creates the User with profileCompleted=false. The client MUST send
 * the same `x-device-id` header used at signup/start.
 */
export class SignupSetPasswordDto {
  @IsString()
  signupToken!: string;

  @IsString()
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{10,128}$/, {
    message:
      'Password must be 10-128 characters, with at least one letter and one digit',
  })
  password!: string;
}