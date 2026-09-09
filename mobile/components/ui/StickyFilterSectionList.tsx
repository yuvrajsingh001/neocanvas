import { useRef, useState, type ReactNode } from 'react';
import {
  SectionList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type SectionListProps,
  View,
} from 'react-native';
import { useTheme } from '../../lib/ThemeContext';
import { hiddenScrollProps, scrollClipHorizontalStyle } from '../../lib/layout';
import { PinnedFiltersProvider } from './pinnedFiltersContext';
import { StickyFilterShell } from './StickyFilterShell';

export { StickyFilterShell };
export { usePinnedFilters } from './pinnedFiltersContext';

type Section = { key: string; data: unknown[] };

type Props<ItemT, RowT> = Omit<
  SectionListProps<RowT, Section>,
  'ListHeaderComponent' | 'renderSectionHeader' | 'stickySectionHeadersEnabled' | 'onScroll'
> & {
  intro: ReactNode;
  filters: ReactNode;
  /** Renders below sticky filters in the scroll header (e.g. widgets on Discover → All). */
  afterFilters?: ReactNode;
  /** Page inset for intro + filter controls; scroll + blur stay full width. */
  horizontalPadding: number;
  onScrollExtra?: SectionListProps<RowT, Section>['onScroll'];
};

/** Scrollable intro + filters that pin below the brand once intro scrolls off-screen. */
export function StickyFilterSectionList<ItemT, RowT>({
  intro,
  filters,
  afterFilters,
  horizontalPadding,
  onScrollExtra,
  ...rest
}: Props<ItemT, RowT>) {
  const { colors } = useTheme();
  const [pinned, setPinned] = useState(false);
  const introHeightRef = useRef(0);
  const filterHeightRef = useRef(0);

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const y = e.nativeEvent.contentOffset.y;
    setPinned(y >= introHeightRef.current - 1);
    onScrollExtra?.(e);
  }

  return (
    <PinnedFiltersProvider pinned={pinned}>
      <View className="relative min-h-0 flex-1">
        {pinned ? (
          <View
            className="absolute left-0 right-0 top-0 z-50 w-full"
            style={{ backgroundColor: colors.bg, zIndex: 50 }}
          >
            <View onLayout={(e) => { filterHeightRef.current = e.nativeEvent.layout.height; }}>
              {filters}
            </View>
          </View>
        ) : null}

        <SectionList
        {...rest}
        {...hiddenScrollProps}
        style={[{ flex: 1, width: '100%', alignSelf: 'stretch' }, scrollClipHorizontalStyle, rest.style]}
        className={['scrollbar-hide', rest.className].filter(Boolean).join(' ')}
        stickySectionHeadersEnabled={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          { alignItems: 'stretch' },
          rest.contentContainerStyle,
        ]}
        ListHeaderComponent={
          <View style={{ width: '100%', alignSelf: 'stretch' }}>
            <View
              style={{ width: '100%', alignSelf: 'stretch', paddingHorizontal: horizontalPadding }}
              onLayout={(e) => { introHeightRef.current = e.nativeEvent.layout.height; }}
            >
              {intro}
            </View>
            {pinned ? (
              <View style={{ height: filterHeightRef.current || undefined }} />
            ) : (
              <View
                style={{ width: '100%', alignSelf: 'stretch' }}
                onLayout={(e) => { filterHeightRef.current = e.nativeEvent.layout.height; }}
              >
                {filters}
              </View>
            )}
            {afterFilters ? (
              <View style={{ width: '100%', alignSelf: 'stretch' }}>{afterFilters}</View>
            ) : null}
          </View>
        }
      />
      </View>
    </PinnedFiltersProvider>
  );
}
