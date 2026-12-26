import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REASON_CODE } from '@docket/config/src/queue/reason-code';
import type { QueueRowDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';

import { GithubNames } from './GithubNames';

export interface ReasonTextProps {
  reason: QueueRowDto['reasonList'][number];
}

const NAME_SEPARATOR = ', ';

export const ReasonText: FC<ReasonTextProps> = ({ reason }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.reason`);

  switch (reason.code) {
    case REASON_CODE.QuestionNotAnswered: {
      return translate('questionNotAnswered', { count: reason.questionCount });
    }
    case REASON_CODE.DiffersFromStory: {
      return (
        <MarkedText
          text={translate('differsFromStory', { itemIds: reason.itemIdList.join(NAME_SEPARATOR) })}
        />
      );
    }
    case REASON_CODE.ReviewNotReadable: {
      return translate('reviewNotReadable');
    }
    case REASON_CODE.MergedPastReview: {
      return translate('mergedPastReview');
    }
    case REASON_CODE.UserCanNotice: {
      const names = <GithubNames nameList={reason.capabilityList} />;

      return translate.rich('userCanNotice', { names: () => names });
    }
  }
};
