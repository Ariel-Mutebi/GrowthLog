export class AccountLockedError extends Error { }
export class ForbiddenError extends Error { }

export class WeakPasswordError extends Error {
  constructor(public readonly suggestions: readonly string[]) {
    super();
  }
}
