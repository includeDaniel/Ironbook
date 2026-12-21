import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { colors } from '@/theme';

export interface LinePoint {
  /** 0..1 across the chart. */
  x: number;
  value: number;
}

const GRID_LINES = 4;
const PADDING = 8;

/** Minimal line chart: horizontal grid, the line, and a dot on the last point. */
export function LineChart({ points, height = 150 }: { points: LinePoint[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  // A flat line sits in the middle instead of at the edge.
  const span = max - min || 1;
  const toX = (x: number) => PADDING + x * (width - PADDING * 2);
  const toY = (value: number) =>
    max === min ? height / 2 : PADDING + (1 - (value - min) / span) * (height - PADDING * 2);
  const coordinates = points.map((point) => `${toX(point.x)},${toY(point.value)}`).join(' ');
  const last = points[points.length - 1];

  return (
    <View
      style={[styles.container, { height }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          {Array.from({ length: GRID_LINES }, (_, i) => {
            const y = PADDING + (i / (GRID_LINES - 1)) * (height - PADDING * 2);
            return (
              <Line
                key={i}
                x1={0}
                x2={width}
                y1={y}
                y2={y}
                stroke={colors.border.default}
                strokeWidth={StyleSheet.hairlineWidth}
              />
            );
          })}
          {points.length > 1 && (
            <Polyline
              points={coordinates}
              fill="none"
              stroke={colors.text.primary}
              strokeWidth={1.75}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {last && (
            <Circle cx={toX(last.x)} cy={toY(last.value)} r={4.5} fill={colors.accent.default} />
          )}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
});
