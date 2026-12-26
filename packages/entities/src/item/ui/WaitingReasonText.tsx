import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { RISKY_KIND } from '@docket/config/src/queue/risky-kind';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';
import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';

import { GithubNames } from './GithubNames';

export interface WaitingReasonTextProps {
  reason: WaitingItemDto['reason'];
}

const NAME_SEPARATOR = ', ';
const EMPTY_LENGTH = 0;

const MESSAGE_KEY_BY_RISKY_KIND = {
  [RISKY_KIND.AgentRules]: 'agentRules',
  [RISKY_KIND.DatabaseMigration]: 'databaseMigration',
} as const;

export const WaitingReasonText: FC<WaitingReasonTextProps> = ({ reason }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.waitingReason`);

  switch (reason.code) {
    case WAITING_REASON_CODE.ApprovalNeeded: {
      const { riskyLineCount, riskyKindList, riskyDirectoryList } = reason;
      const kinds = riskyKindList
        .map((kind) => translate(`kind.${MESSAGE_KEY_BY_RISKY_KIND[kind]}`))
        .join(NAME_SEPARATOR);
      const hasBoth =
        riskyKindList.length > EMPTY_LENGTH && riskyDirectoryList.length > EMPTY_LENGTH;
      const paths = <GithubNames nameList={riskyDirectoryList} />;

      return translate.rich('approvalNeeded', {
        count: riskyLineCount,
        kinds: hasBoth ? `${kinds}${NAME_SEPARATOR}` : kinds,
        paths: () => paths,
      });
    }
    case WAITING_REASON_CODE.DeviationToAccept: {
      return (
        <MarkedText
          text={translate('deviationToAccept', {
            count: reason.itemIdList.length,
            itemIds: reason.itemIdList.join(NAME_SEPARATOR),
          })}
        />
      );
    }
    case WAITING_REASON_CODE.AgentStopped: {
      return (
        <MarkedText
          text={translate('agentStopped', {
            count: reason.itemIdList.length,
            itemIds: reason.itemIdList.join(NAME_SEPARATOR),
          })}
        />
      );
    }
    case WAITING_REASON_CODE.QuestionToAnswer: {
      return translate('questionToAnswer');
    }
  }
};
