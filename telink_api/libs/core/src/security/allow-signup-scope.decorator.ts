/// @AllowSignupScope() — permits a route to accept JWTs with scope='signup'
/// in addition to the normal scope='access'. Used only on endpoints the
/// signup flow needs before the user has an access token.
import { SetMetadata } from '@nestjs/common';

export const ALLOW_SIGNUP_SCOPE_KEY = 'allow_signup_scope';
export const AllowSignupScope = () =>
  SetMetadata(ALLOW_SIGNUP_SCOPE_KEY, true);