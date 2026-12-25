import type { FC, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REASON_CODE } from '@docket/config/src/queue/reason-code';
import type { QueueRowDto } from '@docket/core/src/api-contract/types.gen';

import { GITHUB_LANGUAGE } from './github-language';

export interface ReasonTextProps {
  reason: QueueRowDto['reasonList'][number];
}

const NAME_SEPARATOR = ', ';

const renderNames = (names: ReactNode): ReactNode => <span lang={GITHUB_LANGUAGE}>{names}</span>;

export const ReasonText: FC<ReasonTextProps> = ({ reason }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.reason`);

  switch (reason.code) {
    case REASON_CODE.QuestionNotAnswered: {
      return translate('questionNotAnswered', { count: reason.questionCount });
    }
    case REASON_CODE.DiffersFromStory: {
      return translate('differsFromStory', { itemIds: reason.itemIdList.join(NAME_SEPARATOR) });
    }
    case REASON_CODE.ReviewNotReadable: {
      return translate('reviewNotReadable');
    }
    case REASON_CODE.MergedPastReview: {
      return translate('mergedPastReview');
    }
    case REASON_CODE.UserCanNotice: {
      return translate.rich('userCanNotice', {
        specNames: reason.capabilityList.join(NAME_SEPARATOR),
        names: renderNames,
      });
    }
  }
};
