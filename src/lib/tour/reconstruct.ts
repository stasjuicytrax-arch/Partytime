import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { materials, type Finish } from './registry';

export type XYZ = [number, number, number];
export const V = (p: XYZ) => new T.Vector3(...p);
export const PI = Math.PI,
  TAU = 2 * PI;
export const D = 3.15,
  H = 2.84;
export const gold = 0xe6b45e,
  dark = 0x251e21,
  brass = 0xb87836;
export type Piece = [number, Finish?];

// Geometry is modelled in local shop coordinates, then batched per wall and
// finish. Each group can be cut away independently in the bird's-eye view.
export class Workshop {
  scene = new T.Scene();
  shell: T.Group[] = [];
  body = new T.Group();
  group = this.body;
  transform = new T.Matrix4();
  bins = new Map<T.Group, Map<string, T.BufferGeometry[]>>();
  paint: ReturnType<typeof materials>;
  ground!: T.Mesh;
  compact: boolean;
  constructor(images: Map<number, T.Texture>, compact: boolean) {
    this.compact = compact;
    this.paint = materials(images, compact);
    this.scene.background = new T.Color(0x100f10);
    this.scene.add(this.body);
    for (let i = 0; i < 5; i++) {
      const wall = new T.Group();
      wall.name = 'architecture';
      this.shell.push(wall);
      this.scene.add(wall);
    }
  }
  local(p: XYZ, yaw: number, build: () => void, tilt = 0) {
    const old = this.transform;
    this.transform = old
      .clone()
      .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, yaw, 0, 'YXZ')).setPosition(...p));
    build();
    this.transform = old;
  }
  section(i: number, p: XYZ, a: number, fn: () => void) {
    this.group = this.shell[i];
    this.local(p, a, fn);
    this.group = this.body;
  }
  add(g: T.BufferGeometry, [c, f = 'matte']: Piece, p: XYZ = [0, 0, 0], rot: XYZ = [0, 0, 0]) {
    if (!g.index) {
      const n = g.getAttribute('position').count;
      g.setIndex(Array.from({ length: n }, (_, i) => i));
    }
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const n = g.getAttribute('position').count;
    if (!g.getAttribute('uv')) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      rgb[3 * i] = (c >> 16) / 255;
      rgb[3 * i + 1] = ((c >> 8) & 255) / 255;
      rgb[3 * i + 2] = (c & 255) / 255;
    }
    g.setAttribute('tint', new T.BufferAttribute(rgb, 3));
    g.applyMatrix4(
      this.transform
        .clone()
        .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot, 'YXZ')).setPosition(...p)),
    );
    if (!this.bins.has(this.group)) this.bins.set(this.group, new Map());
    const bucket = this.bins.get(this.group)!;
    if (!bucket.has(f)) bucket.set(f, []);
    bucket.get(f)!.push(g);
  }
  box(m: Piece, p: XYZ, d: XYZ, r = 0, rot: XYZ = [0, 0, 0]) {
    const g = r > 0 ? new RoundedBoxGeometry(...d, r > 0.03 ? 3 : 1, r) : new T.BoxGeometry(...d);
    this.add(g, m, p, rot);
  }
  ball(m: Piece, p: XYZ, d: XYZ, rot: XYZ = [0, 0, 0], n = 16) {
    this.add(new T.SphereGeometry(1, n, Math.max(8, n * 0.65)).scale(...d), m, p, rot);
  }
  rod(m: Piece, a: XYZ, b: XYZ, r: number, r2 = r, n = 12) {
    const start = V(a),
      end = V(b),
      diff = end.clone().sub(start);
    const g = new T.CylinderGeometry(r2, r, diff.length(), n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), diff.normalize()));
    this.add(g, m, start.lerp(end, 0.5).toArray() as XYZ);
  }
  tube(m: Piece, points: XYZ[], r: number, closed = false, n = 18) {
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V), closed), n, r, 7, closed), m);
  }
  lathe(m: Piece, p: XYZ, s: number[][], n = 32) {
    this.add(
      new T.LatheGeometry(
        s.map(([a, b]) => new T.Vector2(a, b)),
        n,
      ),
      m,
      p,
    );
  }
  // Custom parametric surfaces for folded fabric, seats, table linen and trims.
  skin(m: Piece, a: number, b: number, fn: (u: number, v: number) => XYZ) {
    const g = new T.PlaneGeometry(1, 1, a, b),
      pos = g.getAttribute('position');
    for (let j = 0; j <= b; j++)
      for (let i = 0; i <= a; i++) pos.setXYZ(j * (a + 1) + i, ...fn(i / a, 1 - j / b));
    g.computeVertexNormals();
    this.add(g, m);
  }
  panel(id: 7 | 4 | 1, p: XYZ, w: number, h: number, uv: number[], div = 1) {
    const g = new T.PlaneGeometry(w, h, div, div),
      tex = g.getAttribute('uv');
    for (let i = 0; i < tex.count; i++) {
      const u = tex.getX(i),
        v = 1 - tex.getY(i);
      const coord = (o: number) =>
        (1 - v) * ((1 - u) * uv[o] + u * uv[o + 2]) + v * ((1 - u) * uv[o + 4] + u * uv[o + 6]);
      tex.setXY(i, coord(0) / 960, 1 - coord(1) / (id === 7 ? 451 : 639));
    }
    this.add(g, [0xffffff, id === 1 ? 'projection' : id === 4 ? 'printA' : 'printB'], p);
  }
  shadow(x: number, z: number, rx: number, rz: number, strength: number, angle = 0) {
    const pos = new T.Vector3(x, 0, z).applyMatrix4(this.transform);
    const e = this.transform.elements;
    this.paint.shade(pos.x, pos.z, rx, rz, strength, Math.atan2(e[8], e[0]) + angle);
  }
  glow(p: XYZ, size: number, c: number, intensity: number) {
    const sprite = this.paint.flare(size, c, intensity);
    sprite.position.copy(V(p).applyMatrix4(this.transform));
    this.group.add(sprite);
  }
  finish() {
    for (const [group, batch] of this.bins)
      for (const [kind, parts] of batch) {
        const geometry = mergeGeometries(parts, false);
        const mesh = new T.Mesh(geometry, this.paint.get(kind as Finish));
        mesh.name = kind;
        if (kind === 'marble') this.ground = mesh;
        group.add(mesh);
        parts.forEach((p) => p.dispose());
      }
    this.bins.clear();
    this.paint.bake(this.scene, this.ground);
  }
  dispose() {
    this.scene.traverse((obj) => {
      if (obj instanceof T.Mesh) obj.geometry.dispose();
      if (obj instanceof T.Sprite) obj.material.dispose();
    });
    this.paint.dispose();
  }
}
