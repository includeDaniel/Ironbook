import { router } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { restTimer } from './rest-timer';
import { sessionRepository } from './use-sessions';

function openSession(id: string) {
  router.push({ pathname: '/session/[id]', params: { id } });
}

/**
 * Starts a workout from a routine (or a free one), or resumes the one in progress.
 * Only one workout runs at a time: starting another asks what to do with it.
 */
export function useStartWorkout() {
  return useCallback((routineId?: string) => {
    const activeId = sessionRepository.getActiveId();
    if (!activeId) {
      openSession(sessionRepository.start(routineId));
      return;
    }
    const active = sessionRepository.get(activeId);
    if (!active || active.routineId === (routineId ?? null)) {
      openSession(activeId);
      return;
    }
    Alert.alert('Treino em andamento', `"${active.name}" ainda não foi finalizado.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar e começar',
        style: 'destructive',
        onPress: () => {
          sessionRepository.discard(activeId);
          restTimer.stop();
          openSession(sessionRepository.start(routineId));
        },
      },
      { text: 'Continuar', onPress: () => openSession(activeId) },
    ]);
  }, []);
}
