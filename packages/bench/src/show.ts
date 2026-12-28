/** Writes any value so that a person can compare it, also bytes and letters that cannot be seen. */

const MOST = 1200;

function showText(value: string): string {
  return value.replaceAll('\0', '\\0').replaceAll('\t', '\\t').replaceAll('\n', '\\n\n');
}

function showBytes(value: Uint8Array): string {
  let out = '';
  let hidden: string[] = [];
  const flush = () => {
    if (hidden.length > 0) out += `‹${hidden.join(' ')}›`;
    hidden = [];
  };
  for (const byte of value) {
    const isPlain = (byte >= 32 && byte < 127) || byte === 0 || byte === 9 || byte === 10;
    if (isPlain) {
      flush();
      out += showText(String.fromCharCode(byte));
    } else hidden.push(byte.toString(16).padStart(2, '0'));
  }
  flush();
  return out;
}

function write(value: unknown, depth: number): string {
  if (typeof value === 'string') return depth === 0 ? showText(value) : JSON.stringify(value);
  if (value instanceof Uint8Array) return depth === 0 ? showBytes(value) : `"${showBytes(value)}"`;
  if (typeof value === 'function') return 'a function';
  if (value === null || typeof value !== 'object') return String(value);
  if (depth > 6) return '…';
  const space = '  '.repeat(depth);
  const isList = Array.isArray(value);
  const rows = Object.entries(value).map(
    ([key, item]) => `${space}  ${isList ? '' : `${key}: `}${write(item, depth + 1)}`,
  );
  const [open, close] = isList ? '[]' : '{}';
  return rows.length === 0 ? `${open}${close}` : `${open}\n${rows.join(',\n')}\n${space}${close}`;
}

export function show(value: unknown): string {
  const out = write(value, 0);
  return out.length > MOST ? `${out.slice(0, MOST)}…` : out;
}
