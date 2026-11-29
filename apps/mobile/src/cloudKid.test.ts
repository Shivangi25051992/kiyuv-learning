import { describe, expect, it } from 'vitest';
import { parseCloudKid } from './cloudKid';

describe('cloud child profile', () => {
  it('keeps only what the app needs and never a plain first name', () => {
    const kid = parseCloudKid('u1', 'k1', {
      nickname: 'Star',
      age: 7,
      nameEnc: 'v1.ciphertext',
      name: 'Plainname',
      email: 'a@b.c',
      stars: 12,
      topics: { 'g-add10': { p: 2, c: 2, b: 2, m: false }, bad: { p: 'x' } },
    });
    expect(kid).toMatchObject({ nickname: 'Star', age: 7, owner: 'u1.k1' });
    expect(kid?.progress.stars).toBe(12);
    expect(Object.keys(kid?.progress.topics ?? {})).toEqual(['g-add10']);
    // The encrypted value is kept so the server can decrypt it for the parent.
    expect(kid?.nameEnc).toBe('v1.ciphertext');
    expect(JSON.stringify(kid)).not.toContain('Plainname');
    expect(JSON.stringify(kid)).not.toContain('a@b.c');
  });

  it('keeps a new child in a reused slot apart from the previous one', () => {
    const first = parseCloudKid('u1', 'k1', { age: 7, childId: 'a'.repeat(32) });
    const second = parseCloudKid('u1', 'k1', { age: 7, childId: 'b'.repeat(32) });
    expect(first?.owner).not.toBe(second?.owner);
  });

  it('rejects an unknown slot or an impossible age', () => {
    expect(parseCloudKid('u1', 'x9', { age: 7 })).toBeNull();
    expect(parseCloudKid('u1', 'k1', { age: 40 })).toBeNull();
  });
});
