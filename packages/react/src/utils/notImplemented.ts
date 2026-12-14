/**
 * Thrown by hooks whose on-chain write path does not exist yet.
 *
 * `@njord/sdk` can derive PDAs and read accounts but cannot build transactions,
 * so the campaign and affiliate write hooks have nothing to call. Tracked in
 * https://github.com/cryptuon/njord/issues/1
 */
export class NotImplementedError extends Error {
  constructor(action: string) {
    super(
      `${action} is not implemented yet: @njord/sdk has no transaction builders. ` +
        "See https://github.com/cryptuon/njord/issues/1"
    );
    this.name = "NotImplementedError";
  }
}

export function notImplemented(action: string): never {
  throw new NotImplementedError(action);
}
