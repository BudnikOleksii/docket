import type { FC } from 'react';

import { useRef } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ScreenLinks } from '@docket/entities/src/item/ui/AgeBar';
import { AgeBar } from '@docket/entities/src/item/ui/AgeBar';
import { ApiFailure } from '@docket/entities/src/item/ui/ApiFailure';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { RepositoryFailure } from '@docket/entities/src/item/ui/RepositoryFailure';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';
import type { AnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';
import type { PostedAnswer } from '@docket/features/src/item-answer/ui/use-answer';
import type { Approval } from '@docket/features/src/item-approve/ui/use-approval';

import { ItemContent } from './ItemContent';
import { ItemDecision } from './ItemDecision';
import classes from './ItemScreen.module.scss';
import { useItem } from './use-item';

export interface ItemScreenProps extends ScreenLinks {
  backendApi: Pick<
    BackendApi,
    'approveItem' | 'commentOnItem' | 'createIssue' | 'fetchItem' | 'markSeen' | 'unmarkSeen'
  >;
  owner: string;
  repo: string;
  number: string;
  ItemLink: FC<ItemLinkProps>;
  /** They stay when the page goes away. */
  drafts: AnswerDrafts;
  /** GitHub has confirmed the approval, so there is nothing left to do here. */
  onApproved: (approval: Approval) => void;
  /** The same for an answer or a comment. */
  onAnswered: (postedAnswer: PostedAnswer) => void;
}

const ONLY_BY_THE_PAGE = -1;

export const ItemScreen: FC<ItemScreenProps> = ({
  backendApi,
  owner,
  repo,
  number,
  QueueLink,
  SettingsLink,
  ItemLink,
  drafts,
  onApproved,
  onAnswered,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const { answer, repository, readAt, isError, problem, now, tryAgain } = useItem({
    backendApi,
    owner,
    repo,
    number,
  });
  const mainRef = useRef<HTMLElement>(null);
  const age = useAgeText({ readAt, now });
  const failure = repository?.failure ?? null;

  return (
    <>
      <AgeBar
        isWide
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        age={age}
        openScreen="item"
      />
      <main ref={mainRef} className={classes['page']} tabIndex={ONLY_BY_THE_PAGE}>
        <QueueLink className={classes['back']}>{translate('back')}</QueueLink>
        <div className={classes['notes']}>
          {isError && (
            <ApiFailure
              problem={problem}
              hasOlderData={answer !== undefined}
              readAt={readAt}
              onTryAgain={tryAgain}
            />
          )}
          {repository !== null && failure !== null && (
            <RepositoryFailure failure={failure} repository={repository} />
          )}
        </div>
        <ItemDecision
          key={`${owner}/${repo}/${number}`}
          answer={answer}
          backendApi={backendApi}
          drafts={drafts}
          mainRef={mainRef}
          number={number}
          owner={owner}
          repo={repo}
          renderContent={({ answer: shownAnswer, tick, getIssue }) => (
            <ItemContent
              ItemLink={ItemLink}
              answer={shownAnswer}
              getIssue={getIssue}
              isError={isError}
              name={repo}
              now={now}
              number={number}
              onTick={tick}
            />
          )}
          onAnswered={onAnswered}
          onApproved={onApproved}
        />
      </main>
    </>
  );
};
