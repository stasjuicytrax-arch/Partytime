import * as T from 'three';

// Periodic material data, generated once and filtered with mipmaps. Each channel
// has a separate visual scale: pile, mineral seams, slope and fine fibres.
let packed: Uint8Array | undefined;
const size = 512;
function surfaceData() {
  if (packed) return packed;
  let seed = 81223;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const grid = Float32Array.from({ length: size * size }, () => random() - 0.5);
  function field(x: number, y: number, n: number) {
    const mask = n - 1,
      i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const a = i & mask,
      b = (i + 1) & mask,
      c = (j & mask) * size,
      d = ((j + 1) & mask) * size;
    return (
      (grid[c + a] * (1 - u) + grid[c + b] * u) * (1 - v) + (grid[d + a] * (1 - u) + grid[d + b] * u) * v
    );
  }
  const bytes = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size,
        i = (x + size * y) * 4;
      const fine = field(u * 128, v * 128, 128) * 0.42 + field(u * 256, v * 256, 256) * 0.32;
      const jitter = field(u * 32, v * 32, 32) * 0.37 + field(u * 64, v * 64, 64) * 0.16 + fine * 0.13;
      const swirl = field(u * 8, v * 8, 8) + field(u * 16, v * 16, 16) * 0.51 + jitter;
      const drift = field(u * 4, v * 4, 4) + swirl * 0.38;
      const wool = field(u * 16 + jitter * 1.6, v * 16 + swirl, 16) * 0.49 + jitter * 1.2 + fine * 0.35;
      const fault = field(u * 4 + swirl * 0.36, v * 4 + drift * 0.7, 4) + swirl * 0.14 + jitter * 0.08;
      const band = Math.abs(fault);
      const veins =
        0.76 * Math.exp(-band * 152) +
        0.24 * Math.exp(-band * 31) +
        0.38 * Math.exp(-Math.abs(fault - 0.075) * 186);
      bytes[i] = 128 + 208 * wool;
      bytes[i + 1] = 12 + veins * (190 + swirl * 85) + swirl * 15;
      bytes[i + 2] = 128 + 158 * swirl + 42 * fine;
      bytes[i + 3] = 128 + 156 * grid[i / 4] + 78 * fine;
    }
  return (packed = new Uint8Array(bytes.buffer));
}
export function surfaces() {
  const t = new T.DataTexture(surfaceData(), size, size, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// Project the static furnishing meshes from two different ceiling directions.
// No shadow rendering is needed on pointer movement or for the floor reflection.
export function studioShadows(compact: boolean) {
  const n = compact ? 768 : 1280;
  const make = () =>
    new T.WebGLRenderTarget(n, n, {
      depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType),
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
  const a = make(),
    b = make();
  const depth = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
  const uniforms = {
    shadeA: { value: a.depthTexture },
    shadeB: { value: b.depthTexture },
    sunA: { value: new T.Matrix4() },
    sunB: { value: new T.Matrix4() },
  };
  function bake(renderer: T.WebGLRenderer, scene: T.Scene) {
    const prev = renderer.getRenderTarget(),
      old = scene.overrideMaterial;
    const hidden: T.Object3D[] = [];
    scene.traverseVisible((o) => {
      if (
        o.name === 'architecture' ||
        o instanceof T.Sprite ||
        o.name === 'glass' ||
        o.name === 'marble' ||
        o.name === 'lamp' ||
        o.name === 'roof'
      ) {
        hidden.push(o);
      }
    });
    hidden.forEach((o) => (o.visible = false));
    scene.overrideMaterial = depth;
    const camera = new T.OrthographicCamera(-4.75, 4.75, 4.75, -4.75, 0.1, 18);
    function shoot(x: number, z: number, target: T.WebGLRenderTarget, matrix: T.Matrix4) {
      camera.position.set(x, 8.5, z);
      camera.lookAt(-0.2, 0.7, 0);
      camera.updateMatrixWorld();
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
    }
    try {
      shoot(-3.9, 3.8, a, uniforms.sunA.value);
      shoot(3.2, -4.6, b, uniforms.sunB.value);
    } finally {
      renderer.setRenderTarget(prev);
      scene.overrideMaterial = old;
      hidden.forEach((o) => (o.visible = true));
    }
  }
  return {
    uniforms,
    bake,
    dispose() {
      a.dispose();
      b.dispose();
      depth.dispose();
    },
  };
}
