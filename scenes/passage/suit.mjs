import { Float32BufferAttribute, MathUtils } from 'three';

// The supplied kit has rigid decorative panels with gaps behind the torso
// and at the joints. A pressure layer follows the original skinned surface
// underneath them, including the articulated hips, wrists and knees.
export function closeFlightSuit(flight) {
  flight.traverse((mesh) => {
    if (!mesh.isSkinnedMesh || mesh.material.name !== 'tripo_mat_315c0594') return;
    const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
    const covered = mesh.skeleton.bones.map(({name}) =>
      !/Neck|Head|^POC_/.test(name),
    );
    const lining = new Float32Array(position.count);
    for (let vertex = 0; vertex < position.count; vertex++) {
      let weight = 0;
      for (let influence = 0; influence < 4; influence++) {
        if (covered[skinIndex.getComponent(vertex, influence)])
          weight += skinWeight.getComponent(vertex, influence);
      }
      // End the pressure layer under the collar and around the tail seal.
      lining[vertex] = MathUtils.smoothstep(weight, 0.14, 0.55);
    }
    mesh.geometry.setAttribute('pressureLayer', new Float32BufferAttribute(lining, 1));
    mesh.material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute float pressureLayer; varying float vPressureLayer;\n'
        + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPressureLayer = pressureLayer;');
      shader.fragmentShader = 'varying float vPressureLayer;\n'
        + shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
           vec3 nylon = vec3(0.037, 0.055, 0.112);
           diffuseColor.rgb = mix(diffuseColor.rgb, nylon, vPressureLayer);`,
        );
    };
  });
}
