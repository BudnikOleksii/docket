import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';

const HomePage: FC = () => (
  <main>
    <h1>Docket</h1>
  </main>
);

export const Route = createFileRoute('/')({ component: HomePage });
