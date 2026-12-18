// Liquid Login seal poses — data, not five separate SVGs (DESIGN-CONTRACT.md §6.1).
// Six flat circles sit at (120, 120) in a 240×240 viewBox; each pose moves, scales and
// fades them. The SVG goo filter (feGaussianBlur + feColorMatrix) merges touching blobs,
// so a morph between two poses reads as one drop of ink splitting, lining up and rejoining.

export type SealStage = "login" | "register" | "otp" | "forgot" | "reset";

export interface BlobPose {
  /** Translate in viewBox units from the centre (120, 120). */
  x: number;
  y: number;
  /** Multiplier on the base radius of 22. */
  scale: number;
  opacity: number;
}

export const SEAL_BLOBS = 6;

// The six ledger-dot slots of the OTP row, left to right.
const ROW_X = [-90, -54, -18, 18, 54, 90];
const BEAD_SCALE = 0.42;

// Blobs a pose does not need wait at their row slot, invisible, so they fade in where
// they belong instead of flying across the mark.
function resting(index: number): BlobPose {
  return { x: ROW_X[index] ?? 0, y: 0, scale: BEAD_SCALE, opacity: 0 };
}

function pose(active: BlobPose[]): BlobPose[] {
  return Array.from({ length: SEAL_BLOBS }, (_, index) => active[index] ?? resting(index));
}

export const SEAL_POSES: Record<SealStage, BlobPose[]> = {
  // One settled drop with a small satellite.
  login: pose([
    { x: 0, y: 0, scale: 2.2, opacity: 1 },
    { x: 50, y: -44, scale: 0.55, opacity: 1 },
  ]),
  // The drop splitting into two.
  register: pose([
    { x: -36, y: 0, scale: 1.5, opacity: 1 },
    { x: 36, y: 0, scale: 1.5, opacity: 1 },
  ]),
  // Six small beads in a row like ledger dots.
  otp: ROW_X.map((x) => ({ x, y: 0, scale: BEAD_SCALE, opacity: 1 })),
  // The drop stretched, one bead pulling away.
  forgot: pose([
    { x: -24, y: 0, scale: 1.9, opacity: 1 },
    { x: 70, y: 0, scale: 0.55, opacity: 1 },
  ]),
  // The beads rejoining into a new drop.
  reset: pose([
    { x: 0, y: 0, scale: 1.7, opacity: 1 },
    { x: 48, y: -38, scale: 0.5, opacity: 1 },
    { x: -18, y: 10, scale: 0.8, opacity: 1 },
    { x: 16, y: 12, scale: 0.75, opacity: 1 },
  ]),
};

export const SEAL_BASE_RADIUS = 22;

export function poseTransform(value: BlobPose): string {
  return `translate(${value.x}px, ${value.y}px) scale(${value.scale})`;
}
