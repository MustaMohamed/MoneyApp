import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Strings } from '@/constants/strings';
import { BrandTokens } from '@/constants/theme_tokens';

import { LogoMarkShapes } from './logo_mark';
import { resolveLogoMarkA11y, type LogoA11yRole } from './logo_mark.a11y';
import { LOGO_FULL_VIEWBOX, LOGO_LETTERS, resolveLogoFullBox } from './logo_paths';

export interface LogoFullProps {
  /** Em size in dp; never font-scaled. */
  size: number;
  role: LogoA11yRole;
  style?: StyleProp<ViewStyle>;
}

const FULL_VIEWBOX = `${LOGO_FULL_VIEWBOX.minX} ${LOGO_FULL_VIEWBOX.minY} ${LOGO_FULL_VIEWBOX.width} ${LOGO_FULL_VIEWBOX.height}`;

/** The H and the traced i·r·z as one drawing, so it never waits on Sora loading. */
export function LogoFull({ size, role, style }: LogoFullProps) {
  const a11y = resolveLogoMarkA11y(Strings.logoMarkA11y, role);
  const box = resolveLogoFullBox(size);

  return (
    <View style={style} {...a11y.container}>
      <Svg width={box.width} height={box.height} viewBox={FULL_VIEWBOX} {...a11y.graphic}>
        <LogoMarkShapes />
        <Path d={LOGO_LETTERS.iStem} fill={BrandTokens.cream} />
        <Path d={LOGO_LETTERS.iDot} fill={BrandTokens.gold} />
        <Path d={LOGO_LETTERS.r} fill={BrandTokens.cream} />
        <Path d={LOGO_LETTERS.z} fill={BrandTokens.cream} />
      </Svg>
    </View>
  );
}
