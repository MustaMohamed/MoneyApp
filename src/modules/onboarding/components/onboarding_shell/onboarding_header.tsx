import { Typography } from 'heroui-native';
import { View, useWindowDimensions } from 'react-native';

import { LogoFull } from '@/components/ui/logo_full';
import { StackHeader } from '@/components/ui/stack_header';
import { resolveStackHeaderGeometry } from '@/components/ui/stack_header.geometry';
import { Strings } from '@/constants/strings';
import { Size, Type, lineHeightFor } from '@/constants/theme';

/** A titled step always takes its back handler; omit both for the N1 brand header. */
export type OnboardingHeaderProps =
  | { title: string; onBack: () => void }
  | { title?: undefined; onBack?: undefined };

export function OnboardingHeader(props: OnboardingHeaderProps) {
  const { fontScale } = useWindowDimensions();

  if (props.title !== undefined) return <StackHeader title={props.title} onBack={props.onBack} />;

  const geometry = resolveStackHeaderGeometry(fontScale);

  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', height: geometry.height }}
      className="border-separator justify-between border-b px-2"
    >
      <LogoFull size={Size.logoFullCompact} role="image" />
      <Typography
        className="text-content-secondary"
        style={{ fontSize: Type.micro, lineHeight: lineHeightFor(Type.micro) }}
      >
        {Strings.n1HeaderSetup}
      </Typography>
    </View>
  );
}
