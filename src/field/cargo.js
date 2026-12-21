// The static campaign zip retains the complete binary rig, including custom
// gait, tread, pulse and wear attributes. Some hosts decode .gz themselves.
export async function unpack(response) {
  if (!response.ok) throw new Error('Could not load model ' + response.url + ' (' + response.status + ')');
  const bytes = await response.arrayBuffer();
  const header = new Uint8Array(bytes);
  if (header[0] !== 0x1f || header[1] !== 0x8b) return bytes;
  const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(decoded).arrayBuffer();
}

export const campaignOnly = globalThis.document?.documentElement?.hasAttribute('data-campaign') ?? false;

export async function loadModel(path, loader = new globalThis.THREE.GLTFLoader()) {
  if (!campaignOnly) return loader.loadAsync(path);
  const url = new URL(path, document.baseURI);
  url.pathname += '.gz';
  const buffer = await unpack(await fetch(url));
  return loader.parseAsync(buffer, new URL('.', url).href);
}
