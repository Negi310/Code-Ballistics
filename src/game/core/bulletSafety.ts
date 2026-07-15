export const MAX_TOTAL_BULLETS = 512;
export const ROOT_SHOT_RESERVE = 32;
export const MAX_BULLETS_AFTER_SCRIPT_SPAWN = MAX_TOTAL_BULLETS - ROOT_SHOT_RESERVE;
export const MAX_CHILD_BULLETS_PER_SOURCE_FRAME = 32;
export const MAX_BULLET_SPEED = 15;
export const MIN_BULLET_DAMAGE = 1;
export const MAX_BULLET_DAMAGE = 100;
export const MAX_BULLET_VARIANT = 255;
export const MAX_TURRET_INTERVAL_FRAMES = 600;
export const MAX_TURRET_DURATION_FRAMES = 600;

export interface SafeVelocity {
  vx: number;
  vy: number;
}

export interface RootShotEvictionCandidate {
  canEmitChildren: boolean;
  randomSeed: string;
}

function getCanonicalShotSequence(seed: string): number | null {
  const match = /:shot:(\d+)(?::|$)/.exec(seed)
    ?? /:offline:[^:]+:(\d+)(?::|$)/.exec(seed);
  if (!match) return null;
  const sequence = Number(match[1]);
  return Number.isSafeInteger(sequence) ? sequence : null;
}

export function clampFiniteNumber(value: number, min: number, max: number): number | null {
  if (!Number.isFinite(value)) return null;
  return Math.max(min, Math.min(max, value));
}

export function clampFiniteInteger(value: number, min: number, max: number): number | null {
  const clamped = clampFiniteNumber(value, min, max);
  return clamped === null ? null : Math.floor(clamped);
}

export function sanitizeVelocity(vx: number, vy: number): SafeVelocity | null {
  if (!Number.isFinite(vx) || !Number.isFinite(vy)) return null;
  const speed = Math.hypot(vx, vy);
  if (!Number.isFinite(speed)) return null;
  if (speed <= MAX_BULLET_SPEED) return { vx, vy };
  const scale = MAX_BULLET_SPEED / speed;
  return { vx: vx * scale, vy: vy * scale };
}

export function sanitizeDamage(value: number): number | null {
  return clampFiniteNumber(value, MIN_BULLET_DAMAGE, MAX_BULLET_DAMAGE);
}

export function sanitizeVariant(value: number): number | null {
  return clampFiniteInteger(value, 0, MAX_BULLET_VARIANT);
}

export function sanitizeTurretInterval(value: number): number | null {
  return clampFiniteInteger(value, 1, MAX_TURRET_INTERVAL_FRAMES);
}

export function sanitizeTurretDuration(value: number): number | null {
  return clampFiniteInteger(value, 1, MAX_TURRET_DURATION_FRAMES);
}

/**
 * Selects the same expendable bullet on both mirrored clients. Child bullets are
 * preferred, then the oldest authoritative shot sequence, with the canonical seed
 * as a stable tie-break. Simulation age is deliberately ignored because latency
 * can make frame counts differ between the two clients.
 */
export function selectRootShotEvictionCandidate<T extends RootShotEvictionCandidate>(
  bullets: readonly T[],
): T | null {
  let selected: T | null = null;
  for (const bullet of bullets) {
    if (!selected) {
      selected = bullet;
      continue;
    }

    const bulletIsChild = !bullet.canEmitChildren;
    const selectedIsChild = !selected.canEmitChildren;
    if (bulletIsChild !== selectedIsChild) {
      if (bulletIsChild) selected = bullet;
      continue;
    }

    const bulletSequence = getCanonicalShotSequence(bullet.randomSeed);
    const selectedSequence = getCanonicalShotSequence(selected.randomSeed);
    if (bulletSequence !== null && selectedSequence !== null && bulletSequence !== selectedSequence) {
      if (bulletSequence < selectedSequence) selected = bullet;
      continue;
    }

    if (bullet.randomSeed < selected.randomSeed) selected = bullet;
  }
  return selected;
}
