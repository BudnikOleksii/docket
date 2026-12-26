import type { FC, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { RiskyFileGroup } from '@docket/config/src/item/risky-file-group';
import { RISKY_FILE_GROUP } from '@docket/config/src/item/risky-file-group';
import type { RiskyFileDto } from '@docket/core/src/api-contract/types.gen';
import { Badge, BADGE_TONE } from '@docket/ui/src/badge/Badge';
import { Disclosure } from '@docket/ui/src/disclosure/Disclosure';
import { getHiddenCharacterCount } from '@docket/ui/src/hidden-characters/hidden-characters';

import { getLineCount } from '../lib/get-line-count';
import classes from './FileGroup.module.scss';
import { RiskyFile } from './RiskyFile';

export interface FileGroupProps {
  group: RiskyFileGroup;
  fileList: readonly RiskyFileDto[];
}

const EMPTY_LENGTH = 0;
const NO_CHARACTER = 0;

const MESSAGE_KEY_BY_GROUP = {
  [RISKY_FILE_GROUP.Rules]: 'rules',
  [RISKY_FILE_GROUP.Code]: 'code',
  [RISKY_FILE_GROUP.Tests]: 'tests',
} as const;

const checkHasHiddenCharacter = ({ path, previousPath, patch }: RiskyFileDto): boolean =>
  getHiddenCharacterCount({ path, previousPath, diff: patch }) > NO_CHARACTER;

const renderLabel = (name: string, counts: string, note: string | null): ReactNode => (
  <span className={classes['label']}>
    <span className={classes['name']}>{name}</span> <span>{counts}</span>
    {note !== null && (
      <>
        {' '}
        <span className={classes['note']}>
          <Badge tone={BADGE_TONE.Waiting}>{note}</Badge>
        </span>
      </>
    )}
  </span>
);

export const FileGroup: FC<FileGroupProps> = ({ group, fileList }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);

  if (fileList.length === EMPTY_LENGTH) {
    return null;
  }

  const name = translate(`group.${MESSAGE_KEY_BY_GROUP[group]}`);
  const counts = translate('counts', {
    fileCount: fileList.length,
    lineCount: getLineCount(fileList),
  });
  const markedFileCount = fileList.filter(checkHasHiddenCharacter).length;
  const note =
    markedFileCount === EMPTY_LENGTH
      ? null
      : translate('group.hiddenCharacters', { fileCount: markedFileCount });

  return (
    <Disclosure
      defaultOpen={group !== RISKY_FILE_GROUP.Tests}
      headingElement="h2"
      label={renderLabel(name, counts, note)}
    >
      <div className={classes['files']}>
        {fileList.map((file) => (
          <RiskyFile key={file.path} file={file} />
        ))}
      </div>
    </Disclosure>
  );
};
