import { describe, expect, test } from 'vitest';
import { createDisk } from '../src/disk.ts';
import { equal, Mismatch, throws } from '../src/expect.ts';
import { show } from '../src/show.ts';
import { bytesToHex, deflate, hexToBytes, inflate, join, sha1, text } from '../src/tools.ts';

describe('the disk', () => {
  test('knows folders by their files', () => {
    const disk = createDisk(new Map());
    disk.write('a/b/c.txt', 'hello');
    disk.write('a-b.txt', '');
    expect(disk.list()).toEqual(['a', 'a-b.txt']);
    expect(disk.list('a')).toEqual(['b']);
    expect([disk.isFolder('a/b'), disk.isFolder('a/b/c.txt'), disk.exists('a')]).toEqual([
      true,
      false,
      true,
    ]);
    disk.remove('a/b/c.txt');
    expect(disk.exists('a')).toBe(false);
  });

  test('gives out copies, so that nobody changes a file by accident', () => {
    const disk = createDisk(new Map());
    disk.write('a', 'hello');
    disk.read('a').fill(0);
    expect(text(disk.read('a'))).toBe('hello');
  });

  test('explains what is wrong', () => {
    const disk = createDisk(new Map());
    disk.write('folder/a', '');
    expect(() => disk.read('nope')).toThrow('There is no file "nope"');
    expect(() => disk.read('folder')).toThrow('"folder" is a folder');
    expect(() => disk.write('folder', '')).toThrow('"folder" is a folder');
    expect(() => disk.write('b', 5 as never)).toThrow('can only get text or bytes');
    for (const path of ['/a', 'a//b', '../a', 'a/', '']) {
      expect(() => disk.write(path, '')).toThrow('is not a good path');
    }
  });
});

test('the tools do what they say', () => {
  expect(sha1('abc')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
  expect(text(inflate(deflate('hello')))).toBe('hello');
  expect(bytesToHex(hexToBytes('00ff0a'))).toBe('00ff0a');
  expect(() => hexToBytes('xyz')).toThrow('not hexadecimal');
  expect(join('ü', new Uint8Array([1]))).toHaveLength(3);
  expect(() => join(5 as never)).toThrow('not number');
});

describe('comparing', () => {
  test('looks into lists, objects and bytes', () => {
    equal({ a: [1, 'b'], c: null }, { c: null, a: [1, 'b'] }, '');
    equal(join('hi'), join('hi'), '');
    expect(() => equal(join('hi'), 'hi', '')).toThrow(Mismatch);
    expect(() => equal([1], { 0: 1 }, '')).toThrow(Mismatch);
    expect(() => equal({ a: undefined }, { b: undefined }, '')).toThrow(Mismatch);
    throws(() => JSON.parse('{'), '');
    expect(() => throws(() => 5, 'x')).toThrow(Mismatch);
  });

  test('shows letters that cannot be seen', () => {
    expect(show('a\0b\n')).toBe('a\\0b\\n\n');
    expect(show(new Uint8Array([97, 0, 255, 254, 98]))).toBe('a\\0‹ff fe›b');
    expect(show([{ a: 'x' }])).toBe('[\n  {\n    a: "x"\n  }\n]');
    expect(show('x'.repeat(5000)).length).toBeLessThan(1300);
  });

  test('survives a loop', () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(show(loop)).toContain('…');
  });
});
