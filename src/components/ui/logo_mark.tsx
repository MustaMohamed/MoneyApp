import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { Size } from '@/constants/theme';
import { BrandTokens } from '@/constants/theme_tokens';

import { resolveLogoMarkA11y } from './logo_mark.a11y';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX, resolveLogoMarkWidth } from './logo_paths';

export interface LogoMarkProps {
  /** Height in dp; the width follows the H's viewBox. Default `Size.logoMark`. */
  size?: number;
  /** Omit wherever the full logo sits beside the H, or it announces the app twice. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** The H's four shapes from `hirz-mark.svg`, in its own grid; `LogoFull` draws the same group. */
export function LogoMarkShapes() {
  return (
    <G>
      <Path d={LOGO_MARK_PATHS.stem} fill={BrandTokens.cream} />
      <Path
        d={LOGO_MARK_PATHS.arch.d}
        fill="none"
        stroke={BrandTokens.cream}
        strokeWidth={LOGO_MARK_PATHS.arch.strokeWidth}
      />
      <Path d={LOGO_MARK_PATHS.post} fill={BrandTokens.gold} />
      <Path d={LOGO_MARK_PATHS.door} fill={BrandTokens.gold} />
    </G>
  );
}

const MARK_VIEWBOX = `${LOGO_MARK_VIEWBOX.minX} ${LOGO_MARK_VIEWBOX.minY} ${LOGO_MARK_VIEWBOX.width} ${LOGO_MARK_VIEWBOX.height}`;

export function LogoMark({ size = Size.logoMark, accessibilityLabel, style }: LogoMarkProps) {
  const a11y = resolveLogoMarkA11y(accessibilityLabel);

  return (
    <View style={style} {...a11y.container}>
      <Svg
        width={resolveLogoMarkWidth(size)}
        height={size}
        viewBox={MARK_VIEWBOX}
        {...a11y.graphic}
      >
        <LogoMarkShapes />
      </Svg>
    </View>
  );
}
