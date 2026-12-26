import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';

export interface LabelNoteProps {
  text: string;
  /** The pull request on GitHub, when the user should look there. */
  url: string | undefined;
}

/** What is known about the label on the pull request. */
export const LabelNote: FC<LabelNoteProps> = ({ text, url }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemApprove);

  return (
    <>
      <span>{text}</span>
      {url !== undefined && (
        <span>
          <a href={url}>{translate('checkOnGitHub')}</a>
        </span>
      )}
    </>
  );
};
