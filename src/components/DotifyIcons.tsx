import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type Props = {
  color?: string;
  size?: number;
  filled?: boolean;
};

/** Логотип-волна (по мотивам assets/dotify/logo.svg). */
export function DotifyLogoMark({ color = '#ffffff', size = 26 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 384 384" fill={color}>
      <Path d="M53 22H166C249 22 315 66 343 150C344 153 342 155 338 157C295 177 255 169 210 147C159 122 120 95 78 95C64 95 52 98 40 104C37 105 34 103 34 99V41C34 29 41 22 53 22Z" />
      <Path d="M34 147C34 129 50 120 71 119C114 114 152 144 198 167C249 193 295 199 345 177C349 175 351 178 351 184C352 211 345 238 331 260C287 274 248 263 204 241C155 217 117 192 77 194C60 195 45 202 34 214V147Z" />
      <Path d="M34 256C47 238 66 229 88 229C126 229 162 252 204 273C247 295 282 302 320 289C325 287 327 290 323 296C296 336 248 362 184 362H56C42 362 34 354 34 340V256Z" />
    </Svg>
  );
}

export function SolarPlayIcon({ color = '#ffffff', size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M7.5 5.65C7.5 4.46 8.81 3.74 9.81 4.38L19.16 10.33C20.09 10.92 20.09 12.28 19.16 12.87L9.81 18.82C8.81 19.46 7.5 18.74 7.5 17.55V5.65Z" />
    </Svg>
  );
}

export function SolarPauseIcon({ color = '#ffffff', size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x={6} y={5} width={4.5} height={14} rx={1.6} />
      <Rect x={13.5} y={5} width={4.5} height={14} rx={1.6} />
    </Svg>
  );
}

export function SolarStopIcon({ color = '#ffffff', size = 18 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x={6} y={6} width={12} height={12} rx={3} />
    </Svg>
  );
}

export function SolarHeartIcon({ color = '#ffffff', size = 20, filled = false }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}>
      <Path
        d="M12 20.25C12 20.25 4 15.2 4 9.4C4 6.65 6.15 4.5 8.8 4.5C10.35 4.5 11.45 5.25 12 6.25C12.55 5.25 13.65 4.5 15.2 4.5C17.85 4.5 20 6.65 20 9.4C20 15.2 12 20.25 12 20.25Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SolarPlusIcon({ color = '#ffffff', size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5V19M5 12H19"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SolarDownloadIcon({ color = '#ffffff', size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4V14.5M12 14.5L8 10.5M12 14.5L16 10.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5 17.5V18.5C5 19.33 5.67 20 6.5 20H17.5C18.33 20 19 19.33 19 18.5V17.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SolarChevronDownIcon({ color = '#ffffff', size = 22 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9L12 15L18 9"
        stroke={color}
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SolarSlidersIcon({ color = '#ffffff', size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7H20M4 17H20" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      <Circle cx={9} cy={7} r={2.3} fill={color} />
      <Circle cx={15} cy={17} r={2.3} fill={color} />
    </Svg>
  );
}
