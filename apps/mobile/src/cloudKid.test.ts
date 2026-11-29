import { describe, expect, it } from 'vitest';
import { parseCloudKid } from './cloudKid';

describe('cloud child profile', () => {
  it('keeps only what the app needs and never the first name', () => {
    const kid = parseCloudKid('k1', {
      nickname: 'Star',
      age: 7,
      nameEnc: 'secret',
      stars: 12,
      topics: { 'g-add10': { p: 2, c: 2, b: 2, m: false }, bad: { p: 'x' } },
    });
    expect(kid).toMatchObject({ nickname: 'Star', age: 7 });
    expect(kid?.progress.stars).toBe(12);
    expect(Object.keys(kid?.progress.topics ?? {})).toEqual(['g-add10']);
    expect(JSON.stringify(kid)).not.toContain('secret');
  });

  it('rejects an unknown slot or an impossible age', () => {
    expect(parseCloudKid('x9', { age: 7 })).toBeNull();
    expect(parseCloudKid('k1', { age: 40 })).toBeNull();
  });
});
