/** The days whose quiet line is open. The screen forgets them when the user opens a page, so the app keeps them. */
export interface OpenDays {
  checkIsOpen: (date: string) => boolean;
  onToggle: (date: string, isOpen: boolean) => void;
}

export const prepareOpenDays = (): OpenDays => {
  const openDateSet = new Set<string>();

  return {
    checkIsOpen: (date) => openDateSet.has(date),
    onToggle: (date, isOpen) => {
      if (isOpen) {
        openDateSet.add(date);
      } else {
        openDateSet.delete(date);
      }
    },
  };
};
