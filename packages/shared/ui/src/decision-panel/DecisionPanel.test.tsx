import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DecisionPanel } from './DecisionPanel';

const CONTENT = 'The lines';

describe('DecisionPanel', () => {
  it('stands after the content, with its explanation', () => {
    const { container } = render(
      <DecisionPanel action="Approve" explanation="It sets a label.">
        {CONTENT}
      </DecisionPanel>,
    );

    expect(container).toHaveTextContent(`${CONTENT}ApproveIt sets a label.`);
  });

  it('keeps the element of the content when the action goes', () => {
    const { rerender } = render(
      <DecisionPanel action="Approve">
        <p>{CONTENT}</p>
      </DecisionPanel>,
    );
    const content = screen.getByText(CONTENT);
    rerender(
      <DecisionPanel action={null}>
        <p>{CONTENT}</p>
      </DecisionPanel>,
    );

    expect(screen.getByText(CONTENT)).toBe(content);
    expect(screen.queryByText('Approve')).not.toBeInTheDocument();
  });
});
