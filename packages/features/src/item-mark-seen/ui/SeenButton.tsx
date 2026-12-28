import type { FC, MouseEvent } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';

export interface SeenButtonProps {
  /** Then the button brings it back. */
  isSeen: boolean;
  isRunning: boolean;
  /** Tells the buttons of a list apart, for example "docket #12". */
  pullRequestName?: string | undefined;
  onPress: (isSeen: boolean) => void;
}

const SINGLE_CLICK = 1;

/** "Seen" and "Bring back" are one element, so on a page the focus stays from one to the other. */
export const SeenButton: FC<SeenButtonProps> = ({
  isSeen,
  isRunning,
  pullRequestName,
  onPress,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemMarkSeen);
  const messageKey = isSeen ? 'bringBack' : 'seen';

  const handleClick = ({ detail, currentTarget }: MouseEvent<HTMLButtonElement>): void => {
    // The API answers so fast that the second click of a double click can hit the next button.
    if (detail > SINGLE_CLICK) {
      return;
    }

    // Safari gives a clicked button no focus.
    currentTarget.focus({ preventScroll: true });
    onPress(!isSeen);
  };

  return (
    <Button
      aria-disabled={isRunning}
      aria-label={
        pullRequestName === undefined
          ? undefined
          : translate(`name.${messageKey}`, { pullRequest: pullRequestName })
      }
      variant={BUTTON_VARIANT.Outline}
      onClick={handleClick}
    >
      {translate(messageKey)}
    </Button>
  );
};
