import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

interface RadioTowerLogoProps {
  size?: number;
}

export const RadioTowerLogo: React.FC<RadioTowerLogoProps> = ({ size = 64 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="towerGrad" x1="32" y1="8" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#27C8FF" />
          <Stop offset="0.55" stopColor="#168BFF" />
          <Stop offset="1" stopColor="#2563EB" />
        </LinearGradient>
        <LinearGradient id="waveGrad" x1="8" y1="16" x2="56" y2="36" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#22D3EE" />
          <Stop offset="1" stopColor="#168BFF" />
        </LinearGradient>
      </Defs>

      {/* Outer left & right signal arcs */}
      <Path
        d="M15.5 14C10.5 19 10.5 29 15.5 34"
        stroke="url(#waveGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <Path
        d="M48.5 14C53.5 19 53.5 29 48.5 34"
        stroke="url(#waveGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Inner left & right signal arcs */}
      <Path
        d="M21 18.2C17.8 21.5 17.8 26.8 21 30.1"
        stroke="#27C8FF"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.95"
      />
      <Path
        d="M43 18.2C46.2 21.5 46.2 26.8 43 30.1"
        stroke="#27C8FF"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.95"
      />

      {/* Tower structure */}
      <Path
        d="M32 24L21 54M32 24L43 54"
        stroke="url(#towerGrad)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M25.5 42L38.5 42M27.6 35.5L36.4 35.5M23.5 48.5L39 41.5M40.5 48.5L25 41.5"
        stroke="url(#towerGrad)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Beacon top glow */}
      <Circle cx="32" cy="24" r="6" fill="#27C8FF" opacity="0.22" />
      <Circle cx="32" cy="24" r="3.4" fill="#67E8F9" />
    </Svg>
  );
};
