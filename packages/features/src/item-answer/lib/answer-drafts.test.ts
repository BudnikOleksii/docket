import { describe, expect, it, vi } from 'vitest';

import { prepareAnswerDrafts } from './answer-drafts';

const ADDRESS = { owner: 'owner', repo: 'supertool', number: '230' };
const OTHER_ADDRESS = { ...ADDRESS, number: '229' };
const TEXT = ' Yes.\n';

describe('prepareAnswerDrafts', () => {
  it('has a text for each item, whatever the case of its address', () => {
    const drafts = prepareAnswerDrafts();
    drafts.set({ ...ADDRESS, repo: 'SuperTool' }, TEXT);

    expect(drafts.get({ ...ADDRESS, owner: 'OWNER' })).toBe(TEXT);
    expect(drafts.get(OTHER_ADDRESS)).toBe('');
  });

  it('removes only the text of this item', () => {
    const drafts = prepareAnswerDrafts();
    drafts.set(ADDRESS, TEXT);
    drafts.set(OTHER_ADDRESS, TEXT);
    drafts.remove(ADDRESS);

    expect(drafts.get(ADDRESS)).toBe('');
    expect(drafts.get(OTHER_ADDRESS)).toBe(TEXT);
  });

  it('tells about each change until nobody listens', () => {
    const drafts = prepareAnswerDrafts();
    const handleChange = vi.fn<() => void>();
    const unsubscribe = drafts.subscribe(handleChange);
    drafts.set(ADDRESS, TEXT);

    expect(handleChange).toHaveBeenCalledOnce();

    unsubscribe();
    drafts.remove(ADDRESS);

    expect(handleChange).toHaveBeenCalledOnce();
  });
});
