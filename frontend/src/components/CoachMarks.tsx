import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { measureTourTarget, TOUR_STEPS, type TourRect } from '@/lib/tour';
import { Button, ErrorText } from './ui';
import { colors, font, radius, space } from '@/theme';

const PAD = 8;

/**
 * Recorrido con indicaciones sobre la interfaz real: resalta cada elemento y dice para qué sirve.
 * Cambia de pestaña cuando hace falta. Se marca como visto en el servidor al terminar o saltarlo.
 */
export function CoachMarks() {
  const { updateUser } = useAuth();
  const { height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  // Medida del paso actual; se guarda con su índice para no mostrar la de un paso anterior.
  const [measured, setMeasured] = useState<{ index: number; rect: TourRect | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const rect = measured?.index === index ? measured.rect : null;

  useEffect(() => {
    let cancelled = false;
    router.navigate(step.route);
    // Dar tiempo a que la pestaña se pinte antes de medir.
    const timer = setTimeout(() => {
      measureTourTarget(step.target).then((r) => {
        if (!cancelled) setMeasured({ index, rect: r });
      });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [index, step.route, step.target]);

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      updateUser(await api.me.update({ tourCompleted: true }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : (e as Error).message);
      setBusy(false);
    }
  };

  // La tarjeta va debajo del elemento si cabe; si el elemento está abajo, va encima.
  const cardTop = !rect
    ? height * 0.3
    : rect.y > height / 2
      ? Math.max(space.xl, rect.y - 240)
      : rect.y + rect.height + space.lg;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {rect ? (
        <>
          <View style={[styles.dim, { top: 0, left: 0, right: 0, height: Math.max(0, rect.y - PAD) }]} />
          <View style={[styles.dim, { top: rect.y - PAD, left: 0, width: Math.max(0, rect.x - PAD), height: rect.height + PAD * 2 }]} />
          <View
            style={[styles.dim, { top: rect.y - PAD, left: rect.x + rect.width + PAD, right: 0, height: rect.height + PAD * 2 }]}
          />
          <View style={[styles.dim, { top: rect.y + rect.height + PAD, left: 0, right: 0, bottom: 0 }]} />
          <View
            pointerEvents="none"
            style={[styles.highlight, { top: rect.y - PAD, left: rect.x - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }]}
          />
        </>
      ) : (
        <View style={[styles.dim, StyleSheet.absoluteFill]} />
      )}

      <View style={[styles.card, { top: cardTop }]} accessibilityRole="alert">
        <Text style={font.small}>
          {index + 1} de {TOUR_STEPS.length}
        </Text>
        <Text style={font.h2}>{step.title}</Text>
        <Text style={font.body}>{step.text}</Text>
        <ErrorText message={error} />
        <View style={styles.actions}>
          <Button title="Saltar" variant="ghost" onPress={finish} disabled={busy} testID="tour-skip" />
          <Button
            title={last ? 'Terminar' : 'Siguiente'}
            onPress={() => (last ? finish() : setIndex(index + 1))}
            loading={busy}
            style={styles.next}
            testID="tour-next"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, elevation: 1000 },
  dim: { position: 'absolute', backgroundColor: 'rgba(20, 16, 30, 0.6)' },
  highlight: {
    position: 'absolute',
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.white,
  },
  card: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: colors.panel,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.sm,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.md },
  next: { minHeight: 44, paddingHorizontal: space.xl },
});
