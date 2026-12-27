import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DATABASE_KEY, DATABASE_URL } from '../../netlify/edge-functions/count-visit';
import { PAGES } from '../data/pages';
import { readVisit } from './visit';

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const LAPTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const read = (path: string, headers: Record<string, string> = {}) => readVisit(`https://www.quetin.be${path}`, new Headers({ 'user-agent': LAPTOP, ...headers }));

describe('readVisit', () => {
  it('sees where a visit starts and on which device', () => {
    expect(read('/')).toEqual({ path: '/', device: 'Computer', source: 'Rechtstreeks of onbekend', starts: true });
    expect(read('/contact/', { 'user-agent': PHONE, referer: 'https://www.google.be/' })).toEqual({ path: '/contact/', device: 'Gsm', source: 'Google', starts: true });
    expect(read('/', { referer: 'https://l.facebook.com/x' })?.source).toBe('Facebook');
    expect(read('/', { referer: 'https://notgoogle.be.example.com/' })?.source).toBe('Andere website');
    expect(read('/', { referer: 'geen adres' })?.source).toBe('Rechtstreeks of onbekend');
  });

  it('does not start a new visit on the next page', () => {
    expect(read('/contact/', { referer: 'https://www.quetin.be/' })?.starts).toBe(false);
  });

  it('skips robots, prefetches, files and unknown addresses', () => {
    expect(read('/', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).toBeNull();
    expect(read('/', { 'user-agent': '' })).toBeNull();
    expect(read('/', { 'sec-purpose': 'prefetch;prerender' })).toBeNull();
    expect(read('/', { 'sec-fetch-dest': 'empty' })).toBeNull();
    for (const path of ['/wp-login.php', '/beheer/', '/contact', '/constructor']) expect(read(path)).toBeNull();
  });
});

it('knows every public page, so none is left out of the count', () => {
  const pages = readdirSync('src/pages', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(astro|md)$/.test(f) && !/^(404|beheer)\.|\[/.test(f))
    .map((f) => `/${f.replace(/\.(astro|md)$/, '').replace(/(^|\/)index$/, '')}/`.replace('//', '/'));
  const meat = readdirSync('src/content/vlees').map((f) => `/ons-vlees/${f.replace(/\.md$/, '')}/`);
  expect(Object.keys(PAGES).sort()).toEqual([...pages, ...meat].sort());
});

it('counts in the same database as the site', () => {
  const settings = readFileSync('netlify.toml', 'utf8');
  expect(settings).toContain(`PUBLIC_SUPABASE_URL = "${DATABASE_URL}"`);
  expect(settings).toContain(`PUBLIC_SUPABASE_KEY = "${DATABASE_KEY}"`);
});
