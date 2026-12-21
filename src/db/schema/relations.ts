import { relations } from 'drizzle-orm';

import { activities, exerciseSets, sessionExercises, strengthSessions } from './activities';
import { exercises } from './exercises';
import { personalRecords } from './records';
import { routineExercises, routines } from './routines';

export const routinesRelations = relations(routines, ({ many }) => ({
  exercises: many(routineExercises),
}));

export const routineExercisesRelations = relations(routineExercises, ({ one }) => ({
  routine: one(routines, { fields: [routineExercises.routineId], references: [routines.id] }),
  exercise: one(exercises, { fields: [routineExercises.exerciseId], references: [exercises.id] }),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  strengthSession: one(strengthSessions),
}));

export const strengthSessionsRelations = relations(strengthSessions, ({ one, many }) => ({
  activity: one(activities, {
    fields: [strengthSessions.activityId],
    references: [activities.id],
  }),
  routine: one(routines, { fields: [strengthSessions.routineId], references: [routines.id] }),
  exercises: many(sessionExercises),
}));

export const sessionExercisesRelations = relations(sessionExercises, ({ one, many }) => ({
  session: one(strengthSessions, {
    fields: [sessionExercises.sessionId],
    references: [strengthSessions.id],
  }),
  exercise: one(exercises, { fields: [sessionExercises.exerciseId], references: [exercises.id] }),
  sets: many(exerciseSets),
}));

export const exerciseSetsRelations = relations(exerciseSets, ({ one }) => ({
  sessionExercise: one(sessionExercises, {
    fields: [exerciseSets.sessionExerciseId],
    references: [sessionExercises.id],
  }),
}));

export const personalRecordsRelations = relations(personalRecords, ({ one }) => ({
  exercise: one(exercises, { fields: [personalRecords.exerciseId], references: [exercises.id] }),
  set: one(exerciseSets, { fields: [personalRecords.setId], references: [exerciseSets.id] }),
}));
