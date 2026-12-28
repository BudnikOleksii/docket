import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// There is no layout in jsdom. Whether the place is in view is checked in e2e.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = () => undefined;
}

afterEach(() => {
  cleanup();
});

// No modal dialog is in jsdom. The focus and the page behind it are checked in Storybook and e2e.
const showModal = function showModal(this: HTMLDialogElement): void {
  this.open = true;
};

const close = function close(this: HTMLDialogElement): void {
  if (this.open) {
    this.open = false;
    // Later, as in a browser.
    queueMicrotask(() => {
      this.dispatchEvent(new Event('close'));
    });
  }
};

// A test without a document has no such element at all.
if (typeof HTMLDialogElement !== 'undefined') {
  Object.assign(HTMLDialogElement.prototype, { showModal, close });
}
