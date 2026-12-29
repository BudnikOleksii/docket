import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import type { AppContext } from '@docket/app-shell/src/composition/create-app-context';

export const Route = createRootRouteWithContext<AppContext>()({ component: Outlet });
