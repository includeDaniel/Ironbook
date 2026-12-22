import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Pause, Play } from '@/components/icons';
import { colors, radius, spacing } from '@/theme';

const FRAME_LABELS = ['Início', 'Fim'];
/** Time on each photo while animating: slow enough to read the position. */
export const FRAME_MS = 900;

/**
 * The exercise's photos (start and end of the movement) alternating like a
 * GIF. Play/pause and the "Início"/"Fim" buttons stay visible; picking a
 * position pauses on it. Starts paused when the system asks for less motion.
 */
export function ExerciseDemo({ name, images }: { name: string; images: string[] }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(images.length > 1);
  const canAnimate = images.length > 1;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (active && reduce) setPlaying(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!playing || !canAnimate) return;
    const timer = setInterval(() => setFrame((current) => (current + 1) % images.length), FRAME_MS);
    return () => clearInterval(timer);
  }, [playing, canAnimate, images.length]);

  const showFrame = (index: number) => {
    setPlaying(false);
    setFrame(index);
  };

  return (
    <View style={styles.media}>
      {/* Every photo stays mounted, so switching never waits for a download. */}
      {images.map((uri, index) => (
        <Image
          key={uri}
          source={uri}
          style={[StyleSheet.absoluteFill, index !== frame && styles.hidden]}
          contentFit="cover"
          cachePolicy="disk"
          // Only the photo on screen is read by screen readers.
          accessibilityElementsHidden={index !== frame}
          importantForAccessibility={index === frame ? 'auto' : 'no-hide-descendants'}
          accessibilityLabel={`${name}, posição ${FRAME_LABELS[index] ?? index + 1}`}
        />
      ))}
      {canAnimate && (
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pausar animação' : 'Animar movimento'}
            hitSlop={8}
            onPress={() => setPlaying((value) => !value)}
            style={styles.play}
          >
            {playing ? (
              <Pause size={16} color={colors.text.primary} />
            ) : (
              <Play size={16} color={colors.text.primary} />
            )}
          </Pressable>
          <View style={styles.segmented}>
            {images.map((uri, index) => {
              const selected = !playing && index === frame;
              return (
                <Pressable
                  key={uri}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => showFrame(index)}
                  style={[styles.segment, selected && styles.segmentActive]}
                >
                  <AppText variant="caption" tone={selected ? 'primary' : 'secondary'}>
                    {FRAME_LABELS[index] ?? String(index + 1)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  media: {
    aspectRatio: 1.6,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bg.surface,
  },
  hidden: { opacity: 0 },
  controls: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  play: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm + 3,
    backgroundColor: colors.bg.app,
  },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.sm + 3,
    backgroundColor: colors.bg.app,
  },
  segment: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.sm },
  segmentActive: { backgroundColor: colors.bg.surface2 },
});
