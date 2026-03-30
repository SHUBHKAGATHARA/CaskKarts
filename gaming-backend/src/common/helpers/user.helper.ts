import { ForbiddenException } from '@nestjs/common';

/** Call after confirming user exists. Throws ForbiddenException if user is banned. */
export function ensureActiveUser(user: { status?: string }): void {
  if (user.status === 'banned') {
    throw new ForbiddenException('Account is banned');
  }
}
