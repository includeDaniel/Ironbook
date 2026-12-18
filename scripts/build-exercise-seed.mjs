#!/usr/bin/env node
/**
 * Builds the bundled exercise seed from free-exercise-db (public domain,
 * https://github.com/yuhonas/free-exercise-db), pinned to a commit so the
 * output is reproducible. The curated list and Portuguese names live in
 * scripts/curated-exercises.json.
 *
 * Usage: node scripts/build-exercise-seed.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';

const COMMIT = '1970b4a8326c2e2f65d289aca7f9b7420fddf48e';
const BASE_URL = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${COMMIT}`;
const OUTPUT = new URL('../src/features/exercises/data/seed-exercises.json', import.meta.url);

const curated = JSON.parse(
  await readFile(new URL('./curated-exercises.json', import.meta.url), 'utf8'),
);

const response = await fetch(`${BASE_URL}/dist/exercises.json`);
if (!response.ok) throw new Error(`Download failed: ${response.status}`);
const source = new Map((await response.json()).map((exercise) => [exercise.id, exercise]));

const seed = Object.entries(curated).map(([sourceId, name]) => {
  const exercise = source.get(sourceId);
  if (!exercise) throw new Error(`Exercise not found in free-exercise-db: ${sourceId}`);
  return {
    sourceId,
    name,
    primaryMuscle: exercise.primaryMuscles[0],
    secondaryMuscles: exercise.secondaryMuscles,
    equipment: exercise.equipment,
    instructions: exercise.instructions,
    images: exercise.images.map((path) => `${BASE_URL}/exercises/${path}`),
  };
});

await writeFile(OUTPUT, `${JSON.stringify(seed, null, 2)}\n`);
console.log(`Wrote ${seed.length} exercises to ${OUTPUT.pathname}`);
