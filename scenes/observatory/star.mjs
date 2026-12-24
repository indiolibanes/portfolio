import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { cycleSeconds, wishStart } from './routine.mjs';

// A shooting star that crosses from behind her shoulder towards the Moon, once a cycle.
export function createShootingStar() {
  const geometry = new BufferGeometry();
  // A tapered tail along -x, with a bright head at the origin.
  geometry.setAttribute('position', new Float32BufferAttribute([0.03, 0, 0, 0, 0.016, 0, -0.55, 0, 0, 0, -0.016, 0], 3));
  geometry.setAttribute('color', new Float32BufferAttribute([1, 1, 1, 1, 0.86, 0.6, 0, 0, 0, 1, 0.86, 0.6], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: 2 });
  const object = new Mesh(geometry, material);
  object.frustumCulled = false;
  object.visible = false;

  // Screen axes of the opening view (yaw -1.3).
  const right = new Vector3(0.267, 0, 0.964),
    centre = new Vector3(-0.1, 0.685, 0.595);
  const from = centre.clone().addScaledVector(right, -1.15).add(new Vector3(0, 1.0, 0));
  const to = centre.clone().addScaledVector(right, 0.3).add(new Vector3(0, 0.52, 0));
  const heading = to.clone().sub(from).normalize();
  const x = new Vector3(1, 0, 0);
  object.quaternion.setFromUnitVectors(x, heading);
  // Turn the flat tail to face the opening view.
  const normal = new Vector3(0, 0, 1).applyQuaternion(object.quaternion);
  const view = new Vector3(-0.964, 0.12, 0.267);
  const facing = view.addScaledVector(heading, -view.dot(heading)).normalize();
  const roll = Math.atan2(normal.clone().cross(facing).dot(heading), normal.dot(facing));
  object.rotateOnWorldAxis(heading, roll);

  return {
    object,
    update(seconds, showing) {
      const u = ((seconds % cycleSeconds) - (wishStart + 0.35)) / 2.6;
      object.visible = showing && u > 0 && u < 1;
      if (!object.visible) return;
      object.position.lerpVectors(from, to, u);
      material.opacity = Math.sin(Math.PI * u) ** 0.6;
    },
  };
}
