import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3,
} from 'three';

export function rainbowExhaust(flight) {
  flight.updateMatrixWorld(true);
  const origin = flight.worldToLocal(flight.getObjectByName('Plume_Root').getWorldPosition(new Vector3()));
  flight.traverse((object) => {
    if (/^SpeedRibbon_\d+$/.test(object.name)) object.visible = false;
  });

  // A strip facing the viewer keeps the six bands distinct as the camera orbits.
  // It widens only after leaving the nozzle.
  const positions = [], uvs = [], indices = [];
  const segments = 72;
  for (let step = 0; step <= segments; step++) {
    const t = step / segments;
    for (const side of [0, 1]) {
      positions.push(t * 2.45, side - 0.5, 0);
      uvs.push(t, side);
    }
    if (step) {
      const a = 2 * step;
      indices.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  const time = { value: 0 };
  const material = new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { time },
    vertexShader: `
      uniform float time;
      varying vec2 band;
      void main() {
        band = uv;
        float x = position.x;
        float width = mix(.105, .32, smoothstep(0., .7, x));
        float wave = sin(x * 10. - time * 6.) * .027 * smoothstep(0., .35, x);
        vec3 base = -modelViewMatrix[3].xyz;
        vec3 span = cross(base, modelViewMatrix[0].xyz);
        vec3 across = length(span) > .0001 ? normalize(span) : vec3(0., 1., 0.);
        vec3 p = (modelViewMatrix * vec4(x, wave, 0., 1.)).xyz;
        gl_Position = projectionMatrix * vec4(p + across * (position.y * width), 1.);
      }`,
    fragmentShader: `
      varying vec2 band;
      void main() {
        float stripe = floor(clamp(band.y * 6., 0., 5.99));
        vec3 color = vec3(.67,.38,1.);
        if(stripe > .5) color = vec3(.22,.53,1.);
        if(stripe > 1.5) color = vec3(.23,.91,.68);
        if(stripe > 2.5) color = vec3(1.,.94,.39);
        if(stripe > 3.5) color = vec3(1.,.61,.32);
        if(stripe > 4.5) color = vec3(1.,.35,.54);
        float fade = .91 * (1. - smoothstep(.66, 1., band.x));
        float edge = min(band.y, 1. - band.y);
        gl_FragColor = vec4(color, fade * smoothstep(0., .025, edge));
      }`,
  });
  const plume = new Mesh(geometry, material);
  plume.position.copy(origin);
  plume.frustumCulled = false; // The vertex shader expands the ribbon.
  flight.add(plume);
  return (seconds) => { time.value = seconds; };
}
