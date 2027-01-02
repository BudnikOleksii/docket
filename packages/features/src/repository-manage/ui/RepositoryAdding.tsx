import type { ChangeEvent, FC, FormEvent, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { ApiProblemText } from '@docket/entities/src/item/ui/ApiProblemText';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';
import { TextInput } from '@docket/ui/src/text-input/TextInput';

import { ADDING_REASON } from '../lib/get-form-state';
import classes from './RepositoryManage.module.scss';
import { RepositoryText } from './RepositoryText';
import { useAdding } from './use-adding';

export interface RepositoryAddingProps {
  backendApi: Pick<BackendApi, 'addRepository'>;
  /** What the API says is in the list. */
  repositoryList: readonly RepositoryName[];
}

const SENTENCE_SEPARATOR = ' ';

const REASON_KEY = {
  [ADDING_REASON.NotARepository]: 'reason.notARepository',
  [ADDING_REASON.AlreadyListed]: 'reason.alreadyListed',
  [ADDING_REASON.RecordedData]: 'reason.recordedData',
  [ADDING_REASON.GitHubNotAnswering]: 'reason.gitHubNotAnswering',
  [ADDING_REASON.TokenRefused]: 'reason.tokenRefused',
  [ADDING_REASON.LimitReached]: 'reason.limitReached',
  [ADDING_REASON.AccessDenied]: 'reason.accessDenied',
  [ADDING_REASON.ConfigNotReadable]: 'reason.configNotReadable',
  [ADDING_REASON.AnswerNotReadable]: 'reason.answerNotReadable',
  [ADDING_REASON.NotKnown]: 'reason.notKnown',
} as const;

/** The field for one more repository, with what Docket does or why it was not added. */
export const RepositoryAdding: FC<RepositoryAddingProps> = (props) => {
  const translate = useTranslations(I18N_NAMESPACE.repositoryManage);
  const { text, running, problem, changeText, send } = useAdding(props);
  const isRunning = running !== undefined;

  const getNote = (): ReactNode => {
    if (isRunning) {
      const name = <RepositoryText repository={running} />;

      return (
        <span role="status">{translate.rich('field.reading', { repository: () => name })}</span>
      );
    }

    if (problem === undefined) {
      return translate('field.note');
    }

    const name = <RepositoryText repository={problem.repository} />;

    return (
      <span className={classes['reason']} role="alert">
        {problem.apiProblem !== undefined && (
          <>
            <ApiProblemText problem={problem.apiProblem} />
            {SENTENCE_SEPARATOR}
          </>
        )}
        {translate.rich(REASON_KEY[problem.reason], { repository: () => name })}
      </span>
    );
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    changeText(event.target.value);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    send();
  };

  return (
    <form className={classes['form']} onSubmit={handleSubmit}>
      <TextInput
        aria-invalid={problem?.reason === ADDING_REASON.NotARepository}
        autoCapitalize="none"
        autoComplete="off"
        label={translate('field.label')}
        note={getNote()}
        readOnly={isRunning}
        spellCheck={false}
        value={text}
        onChange={handleChange}
      />
      <Button aria-disabled={isRunning} type="submit" variant={BUTTON_VARIANT.Primary}>
        {translate(isRunning ? 'field.adding' : 'field.add')}
      </Button>
    </form>
  );
};
