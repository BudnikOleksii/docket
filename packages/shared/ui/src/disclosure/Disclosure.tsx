import type { FC, PropsWithChildren, ReactNode } from 'react';

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';

import { joinClassNames } from '../class-names/join-class-names';
import classes from './Disclosure.module.scss';

export type DisclosureProps = PropsWithChildren<{
  label: ReactNode;
  defaultOpen?: boolean;
  /** The page opens it each time this number grows. The user can close it again. */
  openRequestCount?: number;
  toggleClassName?: string | undefined;
  /** Makes the label a heading of the page. */
  headingElement?: 'h2' | 'h3';
  onToggle?: (isOpen: boolean) => void;
}>;

const NO_REQUEST = 0;

export const Disclosure: FC<DisclosureProps> = ({
  label,
  defaultOpen = false,
  openRequestCount = NO_REQUEST,
  toggleClassName,
  headingElement: Heading,
  onToggle,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();
  const lastRequestCountRef = useRef(NO_REQUEST);

  const open = useEffectEvent(() => {
    if (!isOpen) {
      setIsOpen(true);
      onToggle?.(true);
    }
  });

  useEffect(() => {
    if (openRequestCount > lastRequestCountRef.current) {
      open();
    }

    lastRequestCountRef.current = openRequestCount;
  }, [openRequestCount]);

  const handleClick = (): void => {
    setIsOpen(!isOpen);
    onToggle?.(!isOpen);
  };

  const toggle = (
    <button
      aria-controls={contentId}
      aria-expanded={isOpen}
      className={joinClassNames(classes['toggle'], toggleClassName)}
      type="button"
      onClick={handleClick}
    >
      <svg aria-hidden className={classes['mark']} viewBox="0 0 12 12">
        <path d="M3.5 1 8.5 6 3.5 11" />
      </svg>
      {label}
    </button>
  );

  return (
    <div>
      {Heading === undefined ? toggle : <Heading className={classes['heading']}>{toggle}</Heading>}
      <div hidden={!isOpen} id={contentId}>
        {children}
      </div>
    </div>
  );
};
