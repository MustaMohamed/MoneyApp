export type LogoA11yRole = 'image' | 'header';

export interface NamedLogoMarkA11y {
  container: {
    accessible: true;
    accessibilityRole: LogoA11yRole;
    accessibilityLabel: string;
  };
  graphic: {
    importantForAccessibility: 'no-hide-descendants';
    accessibilityElementsHidden: true;
  };
}

export interface DecorativeLogoMarkA11y {
  container: {
    accessible: false;
    importantForAccessibility: 'no-hide-descendants';
    accessibilityElementsHidden: true;
  };
  graphic: {
    importantForAccessibility: 'no-hide-descendants';
    accessibilityElementsHidden: true;
  };
}

export type LogoMarkA11y = NamedLogoMarkA11y | DecorativeLogoMarkA11y;

export function resolveLogoMarkA11y(label: string, role?: LogoA11yRole): NamedLogoMarkA11y;
export function resolveLogoMarkA11y(): DecorativeLogoMarkA11y;
export function resolveLogoMarkA11y(label?: string, role?: LogoA11yRole): LogoMarkA11y;
export function resolveLogoMarkA11y(label?: string, role: LogoA11yRole = 'image'): LogoMarkA11y {
  const graphic = {
    importantForAccessibility: 'no-hide-descendants' as const,
    accessibilityElementsHidden: true as const,
  };

  if (label !== undefined) {
    return {
      container: { accessible: true, accessibilityRole: role, accessibilityLabel: label },
      graphic,
    };
  }

  return {
    container: {
      accessible: false,
      importantForAccessibility: 'no-hide-descendants',
      accessibilityElementsHidden: true,
    },
    graphic,
  };
}
