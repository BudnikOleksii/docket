import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ItemLink } from '../../../test/ItemLink';
import { QuietPullRequest } from './QuietPullRequest';

const PULL_REQUEST = {
  repository: { owner: 'owner', name: 'supertool' },
  number: 222,
  title: 'docs(sdd): add stories 15 to 19',
  url: 'https://github.com/owner/supertool/pull/222',
  mergedAt: '2026-12-24T07:50:02Z',
};

describe('QuietPullRequest', () => {
  it('shows the number and the title as a link to its page, in English', () => {
    render(
      <QuietPullRequest ItemLink={ItemLink} isRepositoryShown={false} pullRequest={PULL_REQUEST} />,
    );

    const link = screen.getByRole('link', { name: PULL_REQUEST.title });

    expect(link).toHaveAttribute('href', '/owner/supertool/222');
    expect(link).not.toHaveAttribute('lang');
    expect(screen.getByText(PULL_REQUEST.title)).toHaveAttribute('lang', 'en');
    expect(screen.getByText('#222')).toBeVisible();
  });

  it('puts the name of the repository before the number when it is asked to', () => {
    render(<QuietPullRequest ItemLink={ItemLink} isRepositoryShown pullRequest={PULL_REQUEST} />);

    expect(screen.getByText('supertool #222')).toBeVisible();
  });
});
