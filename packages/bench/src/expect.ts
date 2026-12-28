import { show } from './show.ts';

/** A test found something else than it wanted. */
export class Mismatch extends Error {
  readonly got: string;
  readonly expected: string;
  constructor(what: string, got: unknown, expected: unknown) {
    super(what);
    this.got = show(got);
    this.expected = show(expected);
  }
}

function isSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (a instanceof Uint8Array !== b instanceof Uint8Array) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [one, two] = [Object.entries(a), Object.entries(b)];
  const other = new Map(two);
  return (
    one.length === two.length &&
    one.every(([key, value]) => other.has(key) && isSame(value, other.get(key)))
  );
}

/** `what` is a sentence that helps, such as "The name of an empty file". */
export function equal(got: unknown, expected: unknown, what: string): void {
  if (!isSame(got, expected)) throw new Mismatch(what, got, expected);
}

export function throws(action: () => unknown, what: string): void {
  let result: unknown;
  try {
    result = action();
  } catch {
    return;
  }
  throw new Mismatch(what, result, 'an error');
}
