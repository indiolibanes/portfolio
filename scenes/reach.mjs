import { MathUtils, Quaternion, Vector3 } from 'three';

/** Rotate a joint by a world-space turn, on top of the pose it already has. */
export function rotateWorld(node, delta) {
  const parent = node.parent.getWorldQuaternion(new Quaternion());
  const world = node.getWorldQuaternion(new Quaternion()).premultiply(delta);
  node.quaternion.copy(parent.invert()).multiply(world);
  node.updateMatrixWorld(true);
}

const aim = (node, from, to) => rotateWorld(node, new Quaternion().setFromUnitVectors(from.normalize(), to.normalize()));

/** Two-bone IK: bring `hand` to `target`, with the elbow bending towards `pole`. */
export function reach([upper, lower, hand], target, pole) {
  const a = upper.getWorldPosition(new Vector3()),
    b = lower.getWorldPosition(new Vector3()),
    c = hand.getWorldPosition(new Vector3());
  const first = b.distanceTo(a),
    second = c.distanceTo(b);
  const line = target.clone().sub(a);
  const length = MathUtils.clamp(line.length(), Math.abs(first - second) + 0.01, (first + second) * 0.999);
  line.normalize();
  const along = (first * first - second * second + length * length) / (2 * length);
  const side = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
  const elbow = a.clone().addScaledVector(line, along).addScaledVector(side, Math.sqrt(Math.max(0, first * first - along * along)));
  aim(upper, b.sub(a), elbow.clone().sub(a));
  lower.getWorldPosition(b);
  hand.getWorldPosition(c);
  aim(lower, c.sub(b), a.clone().addScaledVector(line, length).sub(b));
}
