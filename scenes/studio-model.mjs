import { ClampToEdgeWrapping, MirroredRepeatWrapping, RepeatWrapping, Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const wrapping = { 33071: ClampToEdgeWrapping, 33648: MirroredRepeatWrapping };

export async function fetchStudioModel(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('Studio model unavailable');
  return response.arrayBuffer();
}

export async function parseStudioModel(bytes, basePath = '') {
  const glb = new Uint8Array(bytes)[0] === 31
    ? await new Response(
        new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).arrayBuffer()
    : bytes;

  // The models use embedded images. Decode the bytes without fetching a blob URL,
  // so the scene can run under the Studio's same-origin content policy.
  const loader = new GLTFLoader();
  loader.register((parser) => ({
    name: 'StudioTextures',
    loadTexture(index) {
      const { source, sampler } = parser.json.textures[index];
      const { bufferView, mimeType } = parser.json.images[source];
      if (bufferView === undefined) return null; // Let GLTFLoader handle separately hosted images.
      const settings = parser.json.samplers?.[sampler];
      return parser.getDependency('bufferView', bufferView).then(async (data) => {
        const bitmap = await createImageBitmap(new Blob([data], { type: mimeType }), {
          colorSpaceConversion: 'none',
        });
        const texture = new Texture(bitmap);
        texture.wrapS = wrapping[settings?.wrapS] ?? RepeatWrapping;
        texture.wrapT = wrapping[settings?.wrapT] ?? RepeatWrapping;
        texture.flipY = false;
        texture.needsUpdate = true;
        return texture;
      });
    },
  }));
  return loader.parseAsync(glb, basePath);
}
