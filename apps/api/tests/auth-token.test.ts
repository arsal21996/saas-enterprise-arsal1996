import { describe, expect, it } from 'vitest';
import { createRefreshToken, hashRefreshToken } from '../src/utils/refresh-token.js';

describe('refresh token utilities', () => {
  it('creates high-entropy opaque tokens and stores only deterministic hashes', () => {
    const first = createRefreshToken();
    const second = createRefreshToken();
    expect(first).not.toBe(second);
    expect(first.length).toBeGreaterThan(50);
    expect(hashRefreshToken(first)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashRefreshToken(first)).not.toBe(first);
    expect(hashRefreshToken(first)).toBe(hashRefreshToken(first));
  });
});
