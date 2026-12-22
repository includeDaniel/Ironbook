/**
 * Line icons drawn from Lucide (https://lucide.dev, ISC license), the set used in
 * the Figma file. Only the icons the app needs are copied here: importing
 * lucide-react-native pulls every icon into the bundle (about 3 MB).
 */
import Svg, { Circle, Path, Rect } from 'react-native-svg';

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

export const Check = createIcon('Check', <Path d="M20 6 9 17l-5-5" />);
export const ChevronDown = createIcon('ChevronDown', <Path d="m6 9 6 6 6-6" />);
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
export const ArrowDown = createIcon(
  'ArrowDown',
  <>
    <Path d="M12 5v14" />
    <Path d="m19 12-7 7-7-7" />
  </>,
);
export const ArrowUp = createIcon(
  'ArrowUp',
  <>
    <Path d="m5 12 7-7 7 7" />
    <Path d="M12 19V5" />
  </>,
);
export const Calendar = createIcon(
  'Calendar',
  <>
    <Path d="M8 2v3" />
    <Path d="M16 2v3" />
    <Rect x="3" y="4" width="18" height="17" rx="2" />
    <Path d="M3 10h18" />
  </>,
);
export const ChartLine = createIcon(
  'ChartLine',
  <>
    <Path d="M3 3v16a2 2 0 0 0 2 2h16" />
    <Path d="m19 9-5 5-4-4-3 3" />
  </>,
);
export const Ellipsis = createIcon(
  'Ellipsis',
  <>
    <Circle cx="12" cy="12" r="1" />
    <Circle cx="19" cy="12" r="1" />
    <Circle cx="5" cy="12" r="1" />
  </>,
);
export const House = createIcon(
  'House',
  <>
    <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
    <Path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </>,
);
export const List = createIcon(
  'List',
  <>
    <Path d="M3 5h.01" />
    <Path d="M3 12h.01" />
    <Path d="M3 19h.01" />
    <Path d="M8 5h13" />
    <Path d="M8 12h13" />
    <Path d="M8 19h13" />
  </>,
);
export const Trash = createIcon(
  'Trash',
  <>
    <Path d="M10 11v6" />
    <Path d="M14 11v6" />
    <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <Path d="M3 6h18" />
    <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </>,
);
export const Settings = createIcon(
  'Settings',
  <>
    <Path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
    <Circle cx="12" cy="12" r="3" />
  </>,
);
export const Play = createIcon(
  'Play',
  <Path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />,
);
export const Pause = createIcon(
  'Pause',
  <>
    <Rect x="14" y="3" width="5" height="18" rx="1" />
    <Rect x="5" y="3" width="5" height="18" rx="1" />
  </>,
);
