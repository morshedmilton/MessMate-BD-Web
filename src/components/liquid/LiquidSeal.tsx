import { useEffect, useId, useRef } from "react";
import { createTimeline, stagger } from "animejs";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import {
  poseTransform,
  SEAL_BASE_RADIUS,
  SEAL_POSES,
  type BlobPose,
  type SealStage,
} from "./poses";

export type { SealStage } from "./poses";

// The last stage drawn by any seal instance. Routes may remount the studio, so a module-level
// memory lets the next mount start from the previous pose and morph from it (contract §6.1).
let lastStage: SealStage | null = null;

// anime.js v4 named-export API, checked against context7 (/websites/animejs):
// createTimeline({ defaults }) + .add(targets, params, position) with a stagger() position.
const MORPH_DURATION = 420;
const MORPH_EASE = "out(3)";
const MORPH_STAGGER = 40;

interface LiquidSealProps {
  stage: SealStage;
  className?: string;
}

/**
 * Liquid Login ink seal (DESIGN-CONTRACT.md §6.1, §7.3 signature 5).
 * Decorative (aria-hidden, pointer-events none): one goo-filtered group of six flat ember
 * circles. On every stage change one timeline morphs the blobs from the previous pose to the
 * next; reduced motion places them at the target pose instantly. No loop, no idle drift.
 */
export function LiquidSeal({ stage, className = "" }: LiquidSealProps) {
  const reducedMotion = usePrefersReducedMotion();
  const filterId = `mm-goo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const circlesRef = useRef<(SVGCircleElement | null)[]>([]);
  // Render the first frame at the pose the morph starts from, so there is no jump on mount.
  const startRef = useRef<SealStage | null>(null);
  if (startRef.current === null) {
    startRef.current = lastStage && lastStage !== stage ? lastStage : stage;
  }
  const initialPoses = SEAL_POSES[startRef.current];

  useEffect(() => {
    const circles = circlesRef.current;
    const to = SEAL_POSES[stage];
    const fromStage = lastStage && lastStage !== stage ? lastStage : stage;
    const from = SEAL_POSES[fromStage];
    lastStage = stage;

    const write = (index: number, value: BlobPose) => {
      const el = circles[index];
      if (!el) return;
      el.style.transform = poseTransform(value);
      el.style.opacity = String(value.opacity);
    };

    from.forEach((value, index) => write(index, value));

    if (fromStage === stage || reducedMotion) {
      to.forEach((value, index) => write(index, value));
      return;
    }

    // Animate plain pose objects and write the circles on update: deterministic, StrictMode safe.
    const current = from.map((value, index) => ({ ...value, index }));
    const timeline = createTimeline({
      defaults: { duration: MORPH_DURATION, ease: MORPH_EASE },
    });
    timeline.add(
      current,
      {
        x: (_target, index) => to[index ?? 0]?.x ?? 0,
        y: (_target, index) => to[index ?? 0]?.y ?? 0,
        scale: (_target, index) => to[index ?? 0]?.scale ?? 1,
        opacity: (_target, index) => to[index ?? 0]?.opacity ?? 0,
        onUpdate: (self) => {
          const target = self.targets[0] as (BlobPose & { index: number }) | undefined;
          if (target) write(target.index, target);
        },
      },
      stagger(MORPH_STAGGER),
    );

    return () => {
      timeline.cancel();
    };
  }, [stage, reducedMotion]);

  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none block select-none ${className}`.trim()}
    >
      <defs>
        <filter
          id={filterId}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
      {/* One solid fill: --accent (ember) on --bg. */}
      <g filter={`url(#${filterId})`} style={{ fill: "var(--accent)" }}>
        {initialPoses.map((value, index) => (
          <circle
            key={index}
            ref={(el) => {
              circlesRef.current[index] = el;
            }}
            cx={120}
            cy={120}
            r={SEAL_BASE_RADIUS}
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              transform: poseTransform(value),
              opacity: value.opacity,
            }}
          />
        ))}
      </g>
    </svg>
  );
}
