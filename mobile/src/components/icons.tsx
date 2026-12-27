import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

interface P {
  size?: number;
  color: string;
  on?: boolean;
}
const Icon = ({ size = 24, color, width = 2, children }: P & { width?: number; children: ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const HeartIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M12 21s-7.5-4.6-9.5-9.3C1.1 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.1 5 2.9 1.4-1.8 2.9-2.9 5-2.9 3.8 0 5.9 3.9 4.5 7.2C19.5 16.4 12 21 12 21z" />
  </Svg>
);
export const CrossIcon = (p: P) => <Icon width={2.6} {...p}><Path d="M6 6l12 12M18 6L6 18" /></Icon>;
export const UndoIcon = (p: P) => <Icon width={2.2} {...p}><Path d="M9 14L4 9l5-5" /><Path d="M4 9h10.5a5.5 5.5 0 010 11H11" /></Icon>;
export const SlidersIcon = (p: P) => <Icon width={2.2} {...p}><Path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><Circle cx="15" cy="7" r="2" /><Circle cx="9" cy="17" r="2" /></Icon>;
export const GearIcon = (p: P) => (
  <Icon {...p}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </Icon>
);
export const ChevronDown = (p: P) => <Icon width={2.6} {...p}><Path d="M6 9l6 6 6-6" /></Icon>;
export const ChevronRight = (p: P) => <Icon width={2.4} {...p}><Path d="M9 6l6 6-6 6" /></Icon>;
export const ChevronLeft = (p: P) => <Icon width={2.6} {...p}><Path d="M15 5l-7 7 7 7" /></Icon>;
export const SpeakerIcon = (p: P) => <Icon {...p}><Path d="M4 9v6h4l5 4V5L8 9H4z" fill={p.color} stroke="none" /><Path d="M16 8.5a4.5 4.5 0 010 7" /></Icon>;
export const ShareIcon = (p: P) => <Icon {...p}><Path d="M12 3v12M7.5 7.5L12 3l4.5 4.5" /><Path d="M7 11H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2h-1" /></Icon>;
export const PlusIcon = (p: P) => <Icon width={2.4} {...p}><Path d="M12 5v14M5 12h14" /></Icon>;
export const CheckIcon = (p: P) => <Icon width={2.6} {...p}><Path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>;

/* tab bar: outline when idle, filled when on */
export const DeckIcon = (p: P) => <Icon {...p}><Rect x="7" y="3.5" width="12" height="16" rx="3" transform="rotate(8 13 11.5)" fill={p.on ? p.color : "none"} /><Path d="M5.2 7.4 4.6 17a3 3 0 002.8 3.2l5.4.4" /></Icon>;
export const MatchesIcon = (p: P) => <Icon {...p}><Path d="M9.5 19S3.5 15.3 2 11.6C.9 9 2.6 6 5.6 6c1.6 0 2.8.9 3.9 2.3C10.6 6.9 11.8 6 13.4 6c3 0 4.7 3 3.6 5.6C15.5 15.3 9.5 19 9.5 19z" fill={p.on ? p.color : "none"} /><Path d="M17.6 4.8c.6-.5 1.2-.8 1.9-.8 2 0 3.2 2 2.4 3.8-.6 1.4-2.1 2.8-3.4 3.8" /></Icon>;
export const StarIcon = (p: P) => <Icon {...p}><Path d="M12 3.3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.7l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.3z" fill={p.on ? p.color : "none"} /></Icon>;
export const RibbonIcon = (p: P) => <Icon {...p}><Circle cx="12" cy="9" r="5.5" fill={p.on ? p.color : "none"} /><Path d="M8.5 13.3 7 21l5-2.6 5 2.6-1.5-7.7" /></Icon>;

export const GoogleLogo = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);
