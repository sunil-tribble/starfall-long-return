import { unpack } from './cast-unpack.mjs';

self.onmessage = async ({ data: { job, url } }) => {
  try {
    const casting = await unpack(url);
    const arrays = casting.surfaces.flatMap(({ moods, ...cut }) => [...Object.values(cut), moods?.data]);
    self.postMessage({ job, casting }, arrays.filter(ArrayBuffer.isView).map(({ buffer }) => buffer));
  } catch ({ message }) {
    self.postMessage({ job, error: message });
  }
};
