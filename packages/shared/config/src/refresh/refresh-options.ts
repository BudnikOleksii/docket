const REFRESH_INTERVAL_MS = 60_000;

/** Once a minute while the tab is visible; the API is on this machine, so it is asked offline too. */
export const REFRESH_OPTIONS = {
  staleTime: REFRESH_INTERVAL_MS,
  refetchInterval: REFRESH_INTERVAL_MS,
  networkMode: 'always',
  retry: false,
} as const;
