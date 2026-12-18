// Runnable check for the Liquid Login pose data and the installed anime.js timeline API.
// Run with: node src/components/liquid/liquid.selfcheck.mjs  (Node 24+ strips TypeScript types)
import assert from "node:assert/strict";
import { createTimeline, stagger } from "animejs";
import {
  SEAL_BLOBS,
  SEAL_POSES,
  SEAL_BASE_RADIUS,
  poseTransform,
} from "./poses.ts";

const stages = ["login", "register", "otp", "forgot", "reset"];
assert.deepEqual(Object.keys(SEAL_POSES), stages);
for (const stage of stages) {
  const blobs = SEAL_POSES[stage];
  assert.equal(blobs.length, SEAL_BLOBS, `${stage} has six blobs`);
  for (const blob of blobs) {
    for (const key of ["x", "y", "scale", "opacity"]) {
      assert.ok(Number.isFinite(blob[key]), `${stage}.${key} is finite`);
    }
    assert.ok(blob.opacity >= 0 && blob.opacity <= 1, `${stage} opacity in range`);
    assert.ok(blob.scale > 0, `${stage} scale positive`);
  }
  // Knead poses visibly: at least one visible blob in every stage.
  assert.ok(blobs.some((blob) => blob.opacity > 0), `${stage} shows at least one blob`);
  // Stay inside the 240×240 viewBox (blur tails add padding in the filter region).
  for (const blob of blobs) {
    const reach = SEAL_BASE_RADIUS * blob.scale;
    assert.ok(Math.abs(blob.x) + reach <= 120, `${stage} blob fits horizontally`);
    assert.ok(Math.abs(blob.y) + reach <= 120, `${stage} blob fits vertically`);
  }
}
// OTP is six beads in one row.
assert.ok(SEAL_POSES.otp.every((blob) => blob.opacity === 1 && blob.y === 0));
assert.equal(new Set(SEAL_POSES.otp.map((blob) => blob.x)).size, 6);
assert.equal(poseTransform({ x: 1, y: -2, scale: 0.5, opacity: 1 }), "translate(1px, -2px) scale(0.5)");

// anime.js named exports (v4 API on the installed package): createTimeline + stagger position.
assert.equal(typeof createTimeline, "function");
assert.equal(typeof stagger, "function");
const from = SEAL_POSES.login.map((pose, index) => ({ ...pose, index }));
const to = SEAL_POSES.register;
const timeline = createTimeline({ defaults: { duration: 420, ease: "out(3)" } });
timeline.add(
  from,
  {
    x: (_target, index) => to[index].x,
    y: (_target, index) => to[index].y,
    scale: (_target, index) => to[index].scale,
    opacity: (_target, index) => to[index].opacity,
  },
  stagger(40),
);
assert.equal(timeline.duration, 420 + 40 * (SEAL_BLOBS - 1));
assert.equal(typeof timeline.cancel, "function");
timeline.cancel();
console.log("liquid selfcheck passed");
