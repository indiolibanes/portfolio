// Rounds float vertex data inside a GLB so that it gzips better. Accessors, names and layout stay as
// they are: only mantissa bits below what the scene can show are cleared (POSITION keeps ~60 µm at 1 m).
export function roundFloats(source, { position = 14, normal = 10, other = 13 } = {}) {
  const glb = Buffer.from(source);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength));
  const bin = glb.subarray(28 + jsonLength);
  const bits = new Map();
  for (const mesh of json.meshes) {
    for (const { attributes, targets = [] } of mesh.primitives) {
      for (const [name, index] of Object.entries(attributes)) {
        if (name === 'JOINTS_0') continue;
        bits.set(index, name === 'POSITION' ? position : name === 'NORMAL' ? normal : other);
      }
      for (const target of targets) {
        for (const [name, index] of Object.entries(target)) bits.set(index, name === 'POSITION' ? position : normal);
      }
    }
  }
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const scratch = new Float32Array(1);
  const word = new Uint32Array(scratch.buffer);
  const done = new Set();
  for (const [index, keep] of bits) {
    const accessor = json.accessors[index];
    if (accessor.componentType !== 5126) continue;
    const width = widths[accessor.type];
    const mask = (0xffffffff << (23 - keep)) >>> 0;
    const half = 1 << (22 - keep);
    const round = (viewIndex, offset = 0, count, visit) => {
      const view = json.bufferViews[viewIndex];
      const stride = view.byteStride || width * 4;
      const base = (view.byteOffset || 0) + offset;
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < width; c++) {
          const at = base + i * stride + c * 4;
          if (!done.has(at)) {
            done.add(at);
            scratch[0] = bin.readFloatLE(at);
            if (Math.abs(scratch[0]) < 2e-5) scratch[0] = 0;
            else word[0] = ((word[0] + half) & mask) >>> 0;
            bin.writeFloatLE(scratch[0], at);
          }
          visit?.(c, bin.readFloatLE(at));
        }
      }
    };
    if (accessor.sparse) {
      round(accessor.sparse.values.bufferView, accessor.sparse.values.byteOffset, accessor.sparse.count);
    }
    if (accessor.bufferView === undefined) continue;
    const min = Array(width).fill(Infinity);
    const max = Array(width).fill(-Infinity);
    round(accessor.bufferView, accessor.byteOffset, accessor.count, (c, value) => {
      min[c] = Math.min(min[c], value);
      max[c] = Math.max(max[c], value);
    });
    // Declared bounds must still match the data.
    if (accessor.min && !accessor.sparse) Object.assign(accessor, { min, max });
  }
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, ' ')]);
  const head = Buffer.alloc(20);
  [0x46546c67, 2, 28 + text.length + bin.length, text.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4));
  const chunk = Buffer.alloc(8);
  chunk.writeUInt32LE(bin.length, 0);
  chunk.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, text, chunk, bin]);
}
