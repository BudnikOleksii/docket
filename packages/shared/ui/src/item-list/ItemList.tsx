import type { FC } from 'react';

import type { BadgeTone } from '../badge/Badge';

import { Badge } from '../badge/Badge';
import { MarkedText } from '../hidden-characters/MarkedText';
import { Typography } from '../typography/Typography';
import classes from './ItemList.module.scss';

export interface ListedProof {
  /** Unique in its item, because the same proof can stand there twice. */
  id: string;
  text: string;
  url: string | null;
  /** Its text has the language of the list, not the one of the page. */
  isInListLanguage: boolean;
}

export type ListedItem = {
  id: string;
  text: string;
  status: { label: string; tone: BadgeTone };
  note: string | null;
} & (
  | { proofList: readonly ListedProof[]; claimLabel?: never }
  | { proofList?: never; claimLabel: string }
);

export interface ItemListProps {
  itemList: readonly ListedItem[];
  /** The language of the texts and the notes, and of the proofs that say so. */
  language?: string;
}

const EMPTY_LENGTH = 0;

export const ItemList: FC<ItemListProps> = ({ itemList, language }) => {
  const renderProof = ({ text, url, isInListLanguage }: ListedProof) => {
    const proofLanguage = isInListLanguage ? language : undefined;

    return url === null ? (
      <span lang={proofLanguage}>
        <MarkedText text={text} />
      </span>
    ) : (
      <a className={classes['place']} href={url} lang={proofLanguage}>
        <MarkedText text={text} />
      </a>
    );
  };

  return (
    <ul className={classes['list']}>
      {itemList.map(({ id, text, status, note, proofList = [], claimLabel }) => (
        <li key={id} className={classes['item']}>
          <Typography as="span" className={classes['id']} variant="code">
            <MarkedText text={id} />
          </Typography>
          <div className={classes['content']}>
            <Typography lang={language} variant="text">
              <MarkedText text={text} />
            </Typography>
            {note !== null && (
              <Typography className={classes['note']} lang={language} variant="note">
                <MarkedText text={note} />
              </Typography>
            )}
            {proofList.length > EMPTY_LENGTH && (
              <ul className={classes['proofs']}>
                {proofList.map((proof) => (
                  <li key={proof.id}>{renderProof(proof)}</li>
                ))}
              </ul>
            )}
            {claimLabel !== undefined && (
              <div>
                <Badge variant="claim">{claimLabel}</Badge>
              </div>
            )}
          </div>
          <div className={classes['status']}>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
        </li>
      ))}
    </ul>
  );
};
