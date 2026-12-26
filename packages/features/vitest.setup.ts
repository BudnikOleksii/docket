import '@testing-library/jest-dom/vitest';
import { notifyManager } from '@tanstack/react-query';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// By default in a timer, which can fire after the timer that a test waits for.
notifyManager.setScheduler(queueMicrotask);

afterEach(() => {
  cleanup();
});
