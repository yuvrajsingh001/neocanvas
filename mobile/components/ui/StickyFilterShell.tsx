import { type ReactNode } from 'react';
import { View } from 'react-native';
import { usePinnedFilters } from './pinnedFiltersContext';

type ShellProps = {
  children: ReactNode;
  /** Inset filter controls; shell stays full width. */
  horizontalPadding?: number;
};

/** Filter row wrapper — border only while scrolling with intro (not when pinned). */
export function StickyFilterShell({ children, horizontalPadding }: ShellProps) {
  const pinned = usePinnedFilters();

  return (
    <View
      className={`w-full self-stretch pb-2 pt-2 ${pinned ? '' : 'border-b border-frame-line'}`}
    >
      <View
        style={horizontalPadding != null ? { paddingHorizontal: horizontalPadding } : undefined}
      >
        {children}
      </View>
    </View>
  );
}
