/**
 * E2E test environment defaults.
 *
 * Runs before any test file loads, before NestJS ConfigModule reads .env.
 * dotenv does not override existing process.env keys, so anything set here
 * wins over .env values.
 *
 * Why: tests create their own tokens in beforeAll and reuse them across
 * a suite that may run for several minutes. Production token lifetimes are
 * short (15 min). A 60s test lifetime is too short. We force 1h here.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.LOG_LEVEL = 'warn';

// DPoP enforcement off during tests. Tests that want to exercise the
// enforcement path flip it in-memory per test (see test/dpop.e2e-spec.ts).
process.env.DPOP_ENFORCED = 'false';

// Step-up enforcement off during tests by default. Tests that want to
// exercise the enforcement path flip it in-memory per test.
process.env.STEPUP_ENFORCED = 'false';

// Medical encryption key for tests. Base64 of 32 zero bytes.
// NEVER used in production — production reads MEDICAL_MASTER_KEY from .env.
process.env.MEDICAL_MASTER_KEY =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
// Proof-of-work off in tests by default. signup-hardening.e2e-spec.ts
// explicitly toggles POW_ENFORCED=true to verify the enforcement path.
process.env.POW_ENFORCED = 'false';

// Short lockout so lockout tests don't wait 15 minutes. Read at call time
// by auth.constants, but set here so it's guaranteed before any import.
process.env.LOCKOUT_DURATION_SEC = '5';

// Second signal required by authThrottle(). Never set this outside tests.
process.env.THROTTLE_BYPASS = 'true';