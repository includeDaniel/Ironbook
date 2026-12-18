/**
 * Line icons drawn from Lucide (https://lucide.dev, ISC license), the set used in
 * the Figma file. Only the icons the app needs are copied here: importing
 * lucide-react-native pulls every icon into the bundle (about 3 MB).
 */
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

function createIcon(name: string, children: React.ReactNode) {
  function Icon({ size = 24, color = colors.text.primary, strokeWidth = 1.75 }: IconProps) {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </Svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const ChevronLeft = createIcon('ChevronLeft', <Path d="m15 18-6-6 6-6" />);
export const ChevronRight = createIcon('ChevronRight', <Path d="m9 18 6-6-6-6" />);
export const Plus = createIcon(
  'Plus',
  <>
    <Path d="M5 12h14" />
    <Path d="M12 5v14" />
  </>,
);
export const Search = createIcon(
  'Search',
  <>
    <Path d="m21 21-4.34-4.34" />
    <Circle cx="11" cy="11" r="8" />
  </>,
);
