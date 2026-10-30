import {
  IsIn,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ROLES } from '../auth.constants';

export class SignupCompleteDto {
  @IsString()
  signupToken!: string;

  @IsString()
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{10,128}$/, {
    message:
      'Password must be 10-128 characters, with at least one letter and one digit',
  })
  password!: string;

  @IsString()
  @Length(1, 80)
  firstName!: string;

  @IsString()
  @Length(1, 80)
  lastName!: string;

  @IsString()
  @IsIn(ROLES as unknown as string[])
  role!: string;

  @IsString()
  @Length(1, 100)
  jobTitle!: string;
}