import { View } from 'react-native';

import { LogoFull } from '@/components/ui/logo_full';
import { LogoMark } from '@/components/ui/logo_mark';
import { Screen, ScreenScroll } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { Strings } from '@/constants/strings';
import { Size, Spacing } from '@/constants/theme';
import { BrandTokens } from '@/constants/theme_tokens';

import { useAbout } from './about.hook';

export default function AboutScreen() {
  const { state } = useAbout();

  return (
    <Screen edges={['bottom']}>
      <ScreenScroll contentContainerStyle={{ paddingBottom: 48 }}>
        <View className="bg-surface border-border mx-4 mt-6 items-center rounded-2xl border p-6">
          <View
            className="border-border mb-4 items-center justify-center rounded-2xl border"
            style={{
              width: Size.aboutLogoTile,
              height: Size.aboutLogoTile,
              backgroundColor: BrandTokens.tile,
            }}
          >
            <LogoMark size={Size.aboutLogoMark} />
          </View>

          <LogoFull size={Size.logoFull} role="image" style={{ marginBottom: Spacing.xxs }} />

          <Text className="text-muted font-inter text-sm">
            {Strings.aboutVersion(state.version)}
          </Text>
          <Text className="text-muted font-inter mt-0.5 text-sm">
            {Strings.aboutBuild(state.build)}
          </Text>
        </View>

        <View className="bg-surface border-border mx-4 mt-4 rounded-xl border px-4 py-4">
          <Text className="text-muted font-inter text-center text-sm leading-5">
            {Strings.aboutDataNotice}
          </Text>
        </View>
      </ScreenScroll>
    </Screen>
  );
}
