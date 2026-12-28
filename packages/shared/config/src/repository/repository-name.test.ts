import { describe, expect, it } from 'vitest';

import { parseRepositoryAddress, parseRepositoryName } from './repository-name';

const DEMO = { owner: 'owner', name: 'demo' };

describe('parseRepositoryName', () => {
  it.each([
    { text: 'owner/demo', name: DEMO },
    { text: ' owner/demo\n', name: DEMO },
    { text: 'Owner-1/Docket.js_2', name: { owner: 'Owner-1', name: 'Docket.js_2' } },
  ])('reads $text', ({ text, name }) => {
    expect(parseRepositoryName(text)).toEqual(name);
  });

  it.each([
    '',
    ' ',
    'demo',
    'owner/',
    '/demo',
    'owner/.',
    'owner/..',
    '../demo',
    'owner/de mo',
    'owner/demo/pulls',
    'https://github.com/owner/demo',
    'github.com/owner/demo',
  ])('finds no name in %j', (text) => {
    expect(parseRepositoryName(text)).toBeUndefined();
  });
});

describe('parseRepositoryAddress', () => {
  it.each([
    'owner/demo',
    '  owner/demo ',
    'https://github.com/owner/demo',
    ' https://github.com/owner/demo\n',
    'http://github.com/owner/demo',
    'HTTPS://GitHub.com/owner/demo',
    'github.com/owner/demo',
    'www.github.com/owner/demo',
    'https://www.github.com/owner/demo',
    'https://github.com/owner/demo/',
    'https://github.com/owner/demo.git',
    'https://github.com/owner/demo.git/',
    'https://github.com/owner/demo?tab=readme-ov-file',
    'https://github.com/owner/demo/?tab=readme-ov-file#readme',
    'https://github.com/owner/demo#a/b?c',
  ])('reads %j', (text) => {
    expect(parseRepositoryAddress(text)).toEqual(DEMO);
  });

  it('keeps the letter case and the dots of the name', () => {
    expect(parseRepositoryAddress('https://github.com/Owner/Docket.js')).toEqual({
      owner: 'Owner',
      name: 'Docket.js',
    });
  });

  it.each([
    '',
    'demo',
    'owner/..',
    'owner/demo?tab=readme-ov-file',
    'https://github.com/',
    'https://github.com/owner',
    'https://github.com/owner/',
    'https://github.com/owner/..',
    'https://github.com/owner/.git',
    'https://github.com//owner/demo',
    'https://github.com/owner/demo/pull/5',
    'https://github.com/owner/demo/tree/main',
    'https://example.com/owner/demo',
    'https://github.com.example.com/owner/demo',
    'https://example.com/github.com/owner/demo',
    'https://owner@github.com/owner/demo',
    'https://api.github.com/owner/demo',
    'ssh://github.com/owner/demo',
    'git@github.com:owner/demo.git',
  ])('finds no repository in %j', (text) => {
    expect(parseRepositoryAddress(text)).toBeUndefined();
  });
});
