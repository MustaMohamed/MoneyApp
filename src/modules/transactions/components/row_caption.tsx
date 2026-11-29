import { SkeletonGroup } from 'heroui-native';
import { View, useWindowDimensions } from 'react-native';

import { resolveSkeletonBarHeight } from '@/components/ui/skeleton_bar.geometry';
import { Text } from '@/components/ui/text';
import { lineHeightFor } from '@/constants/theme';

import {
  type RowCaptionFit,
  type RowCaptionShrink,
  TRANSACTION_ROW_CAPTION_FONT_SIZE,
  TRANSACTION_ROW_CAPTION_SEPARATOR,
  TRANSACTION_ROW_LINE_GAP,
  resolveRowCaptionShrink,
  resolveRowCaptionTextProps,
  resolveRowCaptionTrail,
  resolveTransactionRowCaptionLines,
} from './transaction_row.helpers';

/** A row's caption: the trail holds whole unless `shrinks` is `'trail'`, and above 1.0 takes its own line; at or below 1.0 a `'whole'` trail wraps bare under the lead, the separator ending the lead's line. */
export function RowCaption({
  lead,
  trail,
  fit,
  shrinks,
}: {
  lead?: string;
  trail?: string;
  fit: RowCaptionFit;
  shrinks?: RowCaptionShrink;
}) {
  const { fontScale } = useWindowDimensions();
  const stacked = resolveTransactionRowCaptionLines(fontScale) === 2;
  const wraps = fit === 'whole' && !stacked;
  const line = resolveRowCaptionTextProps(fit, fontScale);
  const shrink = resolveRowCaptionShrink({ wraps, shrinks });
  // A shrinking trail holds the name alone, so it never ellipsizes down to the separator.
  const joined =
    (wraps || (shrink.trail === 1 && !stacked)) && lead !== undefined && trail !== undefined;
  const leadText = joined ? `${lead}${TRANSACTION_ROW_CAPTION_SEPARATOR}` : lead;
  const trailText = joined ? trail : resolveRowCaptionTrail({ lead, trail, stacked });
  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        flexWrap: wraps ? 'wrap' : undefined,
        gap: stacked ? TRANSACTION_ROW_LINE_GAP : undefined,
        rowGap: wraps ? TRANSACTION_ROW_LINE_GAP : undefined,
        marginTop: TRANSACTION_ROW_LINE_GAP,
      }}
    >
      {leadText === undefined ? null : (
        <Text
          className="font-inter text-content-secondary"
          {...line}
          style={{ ...line.style, flexShrink: shrink.lead }}
        >
          {leadText}
        </Text>
      )}
      {trailText === undefined ? null : (
        <Text
          className="font-inter text-content-secondary"
          {...line}
          style={{ ...line.style, flexShrink: shrink.trail }}
        >
          {trailText}
        </Text>
      )}
    </View>
  );
}

/** The caption bars of a row skeleton: a second bar while the caption takes two lines. */
export function RowCaptionSkeleton() {
  const { fontScale } = useWindowDimensions();
  const bar = {
    height: resolveSkeletonBarHeight(lineHeightFor(TRANSACTION_ROW_CAPTION_FONT_SIZE), fontScale),
    marginTop: TRANSACTION_ROW_LINE_GAP,
  };
  return (
    <>
      <SkeletonGroup.Item className="w-20 rounded-md" style={bar} />
      {resolveTransactionRowCaptionLines(fontScale) === 2 ? (
        <SkeletonGroup.Item className="w-14 rounded-md" style={bar} />
      ) : null}
    </>
  );
}
