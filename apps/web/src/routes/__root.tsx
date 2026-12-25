import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import type { Ports } from '@docket/app-shell/src/composition/create-ports';

export const Route = createRootRouteWithContext<Ports>()({ component: Outlet });
