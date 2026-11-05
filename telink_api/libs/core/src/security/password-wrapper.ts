import { hash as realHash, verify as realVerify } from '@node-rs/argon2';
import { BusinessException } from '../errors/business.exception';

//  Semaphore 
// Argon2id defaults to 64MB RAM per hash. 100 concurrent signups
// = 6.4GB peak  OOM on a small server. Cap concurrent hashes at
// 20 with a queue of 100. Requests beyond that get 429.
const IS_TEST = process.env.NODE_ENV === 'test';
const MAX_CONCURRENT = IS_TEST ? 1000 : 20;
const MAX_QUEUE = IS_TEST ? 10000 : 100;

let active = 0;
const waiters: Array<() => void> = [];

async function acquire(): Promise<void> {
  if (active < MAX_CONCURRENT) {
    active++;
    return;
  }
  if (waiters.length >= MAX_QUEUE) {
    throw new BusinessException(
      'OVERLOADED',
      'Server is processing too many password operations. Retry in a moment.',
      429,
    );
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
  // `release()` hands the slot directly to us (active is unchanged).
}

function release(): void {
  const next = waiters.shift();
  if (next) {
    // Transfer the slot to the next waiter.
    next();
    return;
  }
  active--;
}

export async function passwordHash(plain: string): Promise<string> {
  await acquire();
  try {
    return await realHash(plain);
  } finally {
    release();
  }
}

export async function passwordVerify(
  hash: string,
  plain: string,
): Promise<boolean> {
  await acquire();
  try {
    return await realVerify(hash, plain);
  } finally {
    release();
  }
}

export function getArgon2State(): { active: number; queued: number } {
  return { active, queued: waiters.length };
}
