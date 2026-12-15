import model from '../../scenes/observatory/sophia.glb.gz?url';
import { mountObservatory } from '../../scenes/observatory/observatory.mjs';
import { fetchStudioModel } from '../../scenes/studio-model.mjs';

export function mount(host: HTMLElement, paused: boolean, context: WebGL2RenderingContext) {
  return mountObservatory(host, () => fetchStudioModel(model), { paused, context });
}
