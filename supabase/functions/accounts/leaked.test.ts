import { describe, expect, it, vi } from 'vitest';
import { isLeaked } from './leaked';

// SHA-1 of "password": 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8
const answer = (text: string, status = 200) => vi.fn<typeof fetch>(async () => new Response(text, { status }));

describe('isLeaked', () => {
  it('recognises a password from a known leak and only sends the first five characters of its hash', async () => {
    const ask = answer('0018A45C4D1DEF81644B54AB7F969B88D65:10\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:52256179\r\n');
    expect(await isLeaked('password', ask)).toBe(true);
    expect(ask.mock.calls[0][0]).toBe('https://api.pwnedpasswords.com/range/5BAA6');
  });
  it('ignores padding and other passwords', async () => {
    expect(await isLeaked('password', answer('1E4C9B93F3F0682250B6CF8331B7EE68FD8:0\r\n'))).toBe(false);
    expect(await isLeaked('password', answer('0018A45C4D1DEF81644B54AB7F969B88D65:10'))).toBe(false);
  });
  it('lets the password through when the service does not answer', async () => {
    expect(await isLeaked('password', answer('', 503))).toBe(false);
    expect(await isLeaked('password', vi.fn<typeof fetch>().mockRejectedValue(new Error('offline')))).toBe(false);
  });
});
