import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

type Props = {
  size?: number;
  accent?: string;
  playing?: boolean;
};

/**
 * Анимированное точечное сердце (halftone dot-matrix) для блока «Моей волны».
 */
export function HalftoneHeart({ size = 132, accent = '#c084fc', playing = false }: Props) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: playing ? 1.09 : 1.04,
          duration: playing ? 620 : 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: playing ? 620 : 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [playing, pulse]);

  const dots = useMemo(() => {
    const pts: { x: number; y: number; r: number; o: number }[] = [];
    const cols = 15;
    const rows = 14;
    const step = 100 / cols;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Normalize to heart equation space: x in [-1.35, 1.35], y in [-1.25, 1.35]
        const nx = ((col + 0.5) / cols - 0.5) * 2.6;
        const ny = (0.45 - (row + 0.5) / rows) * 2.55;
        const val = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * Math.pow(ny, 3);
        if (val <= 0.04) {
          const dist = Math.sqrt(nx * nx + ny * ny);
          const r = Math.max(1.2, 3.1 - dist * 0.95);
          const o = Math.max(0.35, Math.min(1, 1.08 - dist * 0.38));
          pts.push({
            x: (col + 0.5) * step,
            y: (row + 0.5) * (100 / rows),
            r,
            o,
          });
        }
      }
    }
    return pts;
  }, []);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {dots.map((d, idx) => (
            <Circle
              key={idx}
              cx={d.x}
              cy={d.y}
              r={d.r}
              fill={accent}
              opacity={d.o}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}
