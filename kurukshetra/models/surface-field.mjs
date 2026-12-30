const T = globalThis.THREE;

// Keep the maps in linear space, in the generator's row order. Premultiplying
// by the mask would destroy the independent relief channels on the eyes and on chased metal.
export function field(url, neutral, tile = false) {
  const texture = new T.Texture();
  if (tile) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.flipY = false;
  texture.anisotropy = 4;
  texture.name = url.pathname.split('/').pop();
  if (typeof document === 'undefined') return { texture };
  texture.image = new ImageData(new Uint8ClampedArray(neutral), 1, 1);
  texture.needsUpdate = true;
  const loaded = fetch(url).then(response => {
    if (!response.ok) throw Error('Surface data ' + texture.name + ' HTTP ' + response.status);
    return response.blob();
  }).then(data => createImageBitmap(data, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
    .then(bitmap => {
      // r147 allocates immutable storage on first draw. Release any
      // 1×1 allocation before changing size, keeping the uniform binding.
      texture.dispose();
      texture.image = bitmap;
      texture.needsUpdate = true;
      return texture;
    }).catch(error => console.error('Could not decode ' + texture.name, error));
  return { texture, loaded };
}
