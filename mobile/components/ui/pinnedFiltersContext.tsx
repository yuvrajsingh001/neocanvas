import { createContext, useContext, type ReactNode } from 'react';

const PinnedFiltersContext = createContext(false);

export function PinnedFiltersProvider({
  pinned,
  children,
}: {
  pinned: boolean;
  children: ReactNode;
}) {
  return <PinnedFiltersContext.Provider value={pinned}>{children}</PinnedFiltersContext.Provider>;
}

/** True while filter controls are fixed above the scrolling list. */
export function usePinnedFilters() {
  return useContext(PinnedFiltersContext);
}
