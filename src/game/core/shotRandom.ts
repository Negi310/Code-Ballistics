import { createSeededRandom } from './seededRandom.ts';

export function createAuthoritativeShotSeed(matchSeed: string, shotSequence: number): string {
  return `${matchSeed}:shot:${shotSequence}`;
}

export function createChildBulletSeed(parentSeed: string, childSequence: number): string {
  return `${parentSeed}:child:${childSequence}`;
}

export function createBulletRandom(seed: string): () => number {
  return createSeededRandom(seed);
}

export function createResourceRandom(matchSeed: string): () => number {
  return createSeededRandom(`${matchSeed}:resources`);
}

export function createEnemyAiRandom(matchSeed: string): () => number {
  return createSeededRandom(`${matchSeed}:enemy-ai`);
}
