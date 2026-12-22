import * as T from 'three';
import { Workshop, D, H, PI, TAU, gold, brass, dark, type XYZ, type Piece } from './reconstruct';
import { barWall, screenWall, width, centreX, bar, entrance } from './layout';
import { awards, furnishings } from './plan';
const trim: Piece = [gold, 'brushed'],
  rim: Piece = [brass, 'metal'],
  black: Piece = [0x1e1a1f, 'matte'],
  brasswork: Piece = [0xc99042, 'metal'];
const velvet: Piece = [0xbb0720, 'wall'];
function molding(b: Workshop, x: number, y: number, w: number, h: number, m: Piece, t: number, z: number) {
  for (const s of [-1, 1]) {
    b.box(m, [x + (s * (w - t)) / 2, y, z], [t, h, 0.016], 0.003);
    b.box(m, [x, y + (s * (h - t)) / 2, z], [w - 2 * t, t, 0.016], 0.003);
  }
}
function frame(b: Workshop, x: number, y: number, w: number, h: number) {
  molding(b, x, y - 0.009, w + 0.009, h + 0.01, [0x661620], 0.047, 0.008);
  molding(b, x, y, w, h, trim, 0.031, 0.017);
  molding(b, x, y, w - 0.063, h - 0.063, rim, 0.009, 0.023);
  molding(b, x, y, w + 0.011, h + 0.011, brasswork, 0.006, 0.02);
}
function sconce(b: Workshop, x: number) {
  b.local([x, 1.763, 0], 0, () => {
    b.box(brasswork, [0, -0.139, 0.043], [0.056, 0.246, 0.042], 0.012);
    b.rod(trim, [0, -0.178, 0.047], [0, -0.178, 0.212], 0.013);
    b.rod(brasswork, [0, -0.229, 0.205], [0, 0.017, 0.205], 0.017);
    b.ball(trim, [0, -0.223, 0.205], [0.022, 0.03, 0.022]);
    b.lathe(
      [0xffdfac, 'lamp'],
      [0, 0, 0.205],
      [
        [0.099, -0.064],
        [0.068, 0.095],
        [0.066, 0.096],
        [0.096, -0.064],
      ],
      28,
    );
    b.rod([0xfff8d3, 'lamp'], [0, -0.063, 0.205], [0, -0.059, 0.205], 0.096, 0.096, 24);
    b.glow([0, 0.021, 0.329], 1.13, 0xffbd83, 0.37);
  });
}
function lampBar(b: Workshop, x: number, y: number, w: number) {
  b.box(black, [x, y, 0.05], [0.096, 0.087, 0.08], 0.006);
  b.rod(brasswork, [x, y, 0.048], [x, y - 0.031, 0.192], 0.009);
  b.box([0x292124, 'brushed'], [x, y - 0.031, 0.191], [w, 0.037, 0.061], 0.009);
  b.box([0xffddb4, 'lamp'], [x, y - 0.051, 0.191], [w * 0.93, 0.006, 0.042]);
  b.glow([x, y - 0.068, 0.211], 0.58, 0xffbc8c, 0.16);
}
function cinema(b: Workshop, front: boolean) {
  const artworks = front
    ? [
        [269, 185, 312, 185, 269, 240, 312, 240],
        [368, 182, 410, 182, 368, 242, 410, 242],
        [467, 182, 509, 183, 466, 242, 508, 242],
        [566, 183, 610, 183, 565, 242, 608, 242],
      ]
    : [
        [87, 135, 174, 135, 87, 249, 174, 249],
        [279, 128, 366, 128, 279, 243, 366, 243],
        [465, 132, 551, 132, 465, 246, 551, 246],
        [654, 134, 742, 134, 654, 248, 742, 248],
      ];
  if (front) {
    b.box([0x221f23, 'lacquer'], [0, 2.565, 0.119], [0.955, 0.268, 0.218], 0.036);
    b.box([0x110e12], [0, 2.51, 0.224], [0.879, 0.075, 0.016], 0.006);
    for (let j = 0; j < 3; j++)
      b.box([0x40383c, 'brushed'], [0, 2.487 + j * 0.021, 0.233], [0.857, 0.007, 0.026], 0.003);
    b.box([0x95b2d8, 'lamp'], [0.398, 2.592, 0.23], [0.019, 0.005, 0.003]);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.98;
    frame(b, x, 1.732, 0.623, 1.329);
    frame(b, x, 0.611, 0.623, 0.642);
    sconce(b, x);
  }
  frame(b, 0, 1.732, 3.126, 1.329);
  frame(b, 0, 0.611, 3.126, 0.642);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.775;
    b.box([0x58151d], [x + 0.008, 1.695, 0.009], [0.473, 0.592, 0.018], 0.006);
    b.box([0x38211a, 'wood'], [x, 1.717, 0.035], [0.45, 0.566, 0.054], 0.012);
    molding(b, x, 1.717, 0.444, 0.559, brasswork, 0.028, 0.064);
    molding(b, x, 1.717, 0.398, 0.514, trim, 0.011, 0.073);
    b.panel(front ? 4 : 7, [x, 1.717, 0.071], 0.38, 0.499, artworks[i]);
    lampBar(b, x, 2.139, 0.468);
  }
}
function envelope(b: Workshop, w: number) {
  b.box(velvet, [0, H / 2, -0.057], [w, 0.0 + H, 0.114]);
  b.box([0x201c21], [0, H - 0.154, 0.008], [w, 0.308, 0.046]);
  b.box([0xc78b42, 'brushed'], [0, 2.512, 0.017], [w, 0.057, 0.036]);
  b.box(trim, [0, 0.064, 0.023], [w, 0.128, 0.046]);
  b.box(rim, [0, 0.144, 0.029], [w, 0.026, 0.057], 0.003);
}
function curtains(b: Workshop) {
  // The two drapes have independent folds with deeper gathers at the hem.
  for (const s of [-1, 1]) {
    const fold = (u: number, v: number): XYZ => {
      const f =
        u * TAU * 6.2 +
        0.9 * Math.sin(u * 11 + v * 3.8) +
        0.21 * Math.sin(u * 39 + v * 7) +
        0.78 * Math.exp(-v * 7) * Math.sin(u * 22);
      const depth =
        (0.063 * Math.cos(f) + 0.015 * Math.sin(f * 2) + 0.01 * Math.sin(f * 3)) * (1.17 - 0.38 * v);
      return [
        s * (1.717 + 1.482 * u + 0.022 * Math.sin(v * 9 + u * 4)),
        0.015 + v * 2.557 + 0.014 * Math.sin(f) * Math.pow(1 - v, 4),
        0.183 + depth + 0.09 * Math.exp(-v * 8),
      ];
    };
    b.skin([0xb20825, 'velour'], b.compact ? 96 : 160, 35, fold);
    for (let j = 0; j < 12; j++) {
      const [x, y, z] = fold(j / 11, 1);
      b.rod(trim, [x, 2.526, z], [x, 2.598, z], 0.007);
    }
  }
  b.rod(brasswork, [-3.13, 2.591, 0.194], [3.13, 2.591, 0.194], 0.016);
  b.box([0x9e6128, 'wood'], [0, 1.265, 0.046], [3.67, 2.53, 0.1]);
  b.panel(1, [0, 1.419, 0.101], 3.243, 1.913, [184, 174, 416, 189, 184, 343, 416, 315], 14);
  for (const s of [-1, 1]) {
    const x = 1.682 * s;
    b.box(trim, [x, 1.29, 0.131], [0.137, 2.411, 0.109]);
    for (let j = -2; j <= 2; j++)
      b.rod(brasswork, [x + j * 0.026, 0.19, 0.19], [x + j * 0.026, 2.44, 0.19], 0.012);
    for (const y of [0.205, 2.379]) {
      b.box(trim, [x, y, 0.142], [0.174, 0.075, 0.142], 0.009);
      b.box(rim, [x, y + 0.042, 0.142], [0.183, 0.016, 0.147], 0.004);
    }
  }
  b.box(trim, [0, 2.477, 0.145], [3.62, 0.092, 0.146], 0.012);
  b.box(trim, [0, 0.101, 0.153], [3.63, 0.196, 0.134], 0.01);
  b.box(brasswork, [0, 0.411, 0.123], [3.39, 0.068, 0.084], 0.004);
  for (const s of [-1, 1]) {
    const x = s * 2.056;
    b.local([x, 2.365, 0.394], -0.21 * s, () => {
      b.box(black, [0, 0, 0], [0.321, 0.51, 0.283], 0.038);
      b.box([0x141519], [0, 0, 0.143], [0.28, 0.462, 0.015], 0.007);
      for (const [y, r] of [
        [0.132, 0.056],
        [-0.07, 0.116],
      ]) {
        b.rod([0x19191b, 'lacquer'], [0, y, 0.147], [0, y, 0.159], r, r, 32);
        b.rod([0x101014], [0, y, 0.158], [0, y, 0.16], r * 0.85, r * 0.85, 32);
      }
      b.ball([0x79aaff, 'lamp'], [-0.1, 0.173, 0.155], [0.007, 0.007, 0.008]);
      b.glow([-0.1, 0.173, 0.176], 0.106, 0x1848ff, 0.85);
    });
  }
}
function entranceDoor(b: Workshop) {
  const { centre, width: w, height: h } = entrance;
  const { opening, depth, step } = entrance;
  // Build two independent returns so the door is set back from the counter.
  const left = centre - opening / 2,
    right = centre + opening / 2;
  b.local([(left - D) / 2, 0, 0], 0, () => envelope(b, left + D));
  b.local([(right + D) / 2, 0, 0], 0, () => envelope(b, D - right));
  const stone: Piece = [0x393133, 'lacquer'];
  const jamb: Piece = [0x938578, 'brushed'];
  b.local([centre, 0, 0], 0, () => {
    for (const sign of [-1, 1]) {
      b.box(velvet, [sign * (opening / 2 + 0.055), H / 2, -depth / 2 - 0.064], [0.11, H, depth + 0.106]);
    }
    b.box(velvet, [0, H / 2, -depth - 0.064], [opening, H, 0.128]);
    b.box([0x211c20], [0, H - 0.155, -depth / 2], [opening, 0.31, depth + 0.089]);
    b.box(velvet, [0, 2.415, -depth * 0.5], [opening, 0.23, depth + 0.005]);
    b.box(stone, [0, step / 2, -depth / 2 + 0.033], [opening, step, depth + 0.082], 0.004);
    b.box([0x635858, 'brushed'], [0, step - 0.008, 0.073], [opening, 0.014, 0.014], 0.002);
    b.shadow(0, 0.084, 0.82, 0.18, 0.64);
    // Short red pier between the recessed entrance and the freestanding rack.
    b.box(velvet, [opening / 2 + 0.12, 1.26, 0.152], [0.24, 2.52, 0.31]);
    b.box(trim, [opening / 2 + 0.12, 0.063, 0.163], [0.254, 0.126, 0.337], 0.003);
    b.box([0x211c20], [opening / 2 + 0.12, 2.68, 0.152], [0.24, 0.32, 0.31]);
    b.shadow(opening / 2 + 0.12, 0.225, 0.23, 0.32, 0.66);
  });
  b.local([centre, step, -depth], 0, () => {
    b.box([0x160f12], [0, h / 2, 0.033], [w + 0.025, h, 0.07]);
    b.box([0x65504a, 'matte'], [0, h / 2, 0.058], [w - 0.005, h - 0.024, 0.041], 0.005);
    for (const sign of [-1, 1]) {
      const x = sign * (w / 2 + 0.039);
      b.box(jamb, [x, h / 2, 0.049], [0.066, h, 0.101], 0.005);
    }
    b.box(jamb, [0, h + 0.033, 0.049], [w + 0.144, 0.066, 0.101], 0.005);
    b.box([0x6a5343, 'brushed'], [0, 0.006, 0.068], [w, 0.012, 0.133], 0.003);
    const x = -w / 2 + 0.083;
    b.rod(trim, [x, 1.013, 0.077], [x, 1.013, 0.092], 0.032, 0.032, 28);
    b.rod(brasswork, [x, 1.013, 0.091], [x, 1.013, 0.145], 0.012);
    b.box(trim, [x + 0.061, 1.013, 0.145], [0.15, 0.023, 0.029], 0.011);
  });
}
function buffet(b: Workshop) {
  const { centre, length, sconce: spacing, light } = bar;
  for (const s of [-1, 1]) {
    frame(b, centre + s * spacing, 1.73, 0.755, 1.308);
    sconce(b, centre + s * spacing);
    lampBar(b, centre + s * light, 2.128, 0.581);
  }
  frame(b, centre, 1.73, 2.26, 1.308);
  b.box([0x951420, 'wood'], [centre, 1.327, 0.115], [2.25, 0.037, 0.219], 0.008);
  b.box([0x231b1c, 'lacquer'], [centre, 0.955, 0.23], [length, 0.048, 0.449], 0.008);
  for (const s of [-1, 0, 1]) {
    const x = centre + s * (length / 2 - 0.088);
    for (const z of [0.052, 0.393]) {
      b.box(black, [x, 0.47, z], [0.034, 0.94, 0.034]);
      b.shadow(x, z, 0.069, 0.072, 0.8);
    }
  }
  b.shadow(centre, 0.218, length * 0.67, 0.365, 0.54);
  entranceDoor(b);
}
function rack(b: Workshop) {
  b.local([-1.952, 0, 0.438], 0, () => {
    for (const s of [-1, 1]) {
      const x = 0.385 * s;
      b.rod(black, [x, 0.05, 0], [x, 2.005, 0], 0.014);
      b.rod(black, [x, 0.05, -0.206], [x, 0.05, 0.206], 0.016);
      for (const v of [-1, 1]) b.ball(black, [x, 0.023, v * 0.201], [0.025, 0.025, 0.02]);
    }
    for (const y of [0.065, 1.694, 1.801]) b.rod(black, [-0.39, y, 0], [0.39, y, 0], 0.013);
    for (let j = 0; j < 6; j++) {
      const x = -0.385 + j * 0.128;
      b.tube(
        black,
        [
          [x, 1.817, 0],
          [x + 0.062, 1.998, 0],
          [x + 0.128, 1.817, 0],
        ],
        0.008,
        false,
        8,
      );
    }
    for (const x of [-0.31, -0.26])
      b.local([x, 1.684, 0.012], 0.65, () => {
        b.tube(
          black,
          [
            [0.034, 0, 0],
            [0.016, 0.031, 0],
            [-0.023, 0.01, 0],
            [0, -0.07, 0],
          ],
          0.006,
        );
        b.tube(
          black,
          [
            [-0.179, -0.166, 0],
            [0, -0.07, 0],
            [0.179, -0.166, 0],
          ],
          0.013,
        );
      });
  });
}
function rig(b: Workshop) {
  b.box([0x292630, 'roof'], [centreX, H + 0.051, 0], [width, 0.102, D * 2]);
  for (const x of [-2.32, -1.11, 1.11, 2.32]) b.box(black, [x, H - 0.022, 0], [0.034, 0.044, D * 2]);
  for (const z of [-2.47, -1.64, 0.0, 1.73, 2.57])
    b.box(black, [centreX, H - 0.038, z], [width, 0.031, 0.041]);
  for (const [x, z] of [
    [-1.11, -2.47],
    [1.11, -2.47],
    [-1.11, 1.73],
    [1.11, 1.73],
    [-2.32, 0.0],
    [2.32, 0.0],
  ]) {
    const f: XYZ = [x * 0.95, 2.591, z * 1.028];
    b.rod(black, [x, 2.789, z], f, 0.049, 0.043);
    b.rod([0xfff4df, 'lamp'], [f[0], 2.587, f[2]], [f[0], 2.592, f[2]], 0.036);
    b.glow([f[0], 2.566, f[2]], 0.77, 0xfff3e8, 0.58);
  }
  b.rod(iron, [0, H, 0], [0, 2.36, 0], 0.027);
  b.box([0xb5b3aa, 'lacquer'], [0, 2.372, 0], [0.275, 0.124, 0.345], 0.023);
  b.rod(black, [0.136, 2.369, -0.089], [0.153, 2.369, -0.089], 0.049);
  b.rod([0xb4e3fa, 'lamp'], [0.151, 2.369, -0.089], [0.158, 2.369, -0.089], 0.036);
  b.glow([0.177, 2.37, -0.089], 0.54, 0x9bcfff, 0.56);
  for (let j = 0; j < 14; j++) b.box(black, [-0.09 + j * 0.014, 2.371, 0.174], [0.006, 0.062, 0.007]);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 5; j++) {
      const x = 1.37 * (i ? 1 : -1) + 0.26 * Math.cos(j * 2.4),
        z = 0.53 * (j - 2),
        r = 0.064 + (j % 3) * 0.016;
      const h = 2.616 + 0.056 * Math.sin(5 * j);
      b.rod(iron, [x, H, z], [x, h, z], 0.003);
      const orb = new T.SphereGeometry(r, 28, 18).toNonIndexed();
      orb.computeVertexNormals();
      b.add(orb, [0xffffff, 'mirror'], [x, h, z]);
    }
}
const iron: Piece = [0x33302c, 'brushed'];
export function buildOscar(images: Map<number, T.Texture>, compact: boolean) {
  const b = new Workshop(images, compact);
  const tile = new T.PlaneGeometry(width, D * 2).rotateX(-PI / 2).translate(centreX, 0, 0);
  b.add(tile, [0xffffff, 'marble']);
  const plinth = new T.Group();
  b.group = plinth;
  b.scene.add(plinth);
  b.box([0x242021], [centreX, -0.083, 0], [width + 0.012, 0.154, 2 * D + 0.012], 0.024);
  b.box(rim, [centreX, -0.138, 0], [width + 0.014, 0.013, 2 * D + 0.014]);
  b.group = b.body;
  plinth.name = 'plinth';
  plinth.visible = false;
  b.section(0, [0, 0, -D], 0, () => {
    b.local([centreX, 0, 0], 0, () => envelope(b, width));
    cinema(b, true);
    rack(b);
  });
  b.section(1, [0, 0, D], PI, () => {
    b.local([-centreX, 0, 0], 0, () => envelope(b, width));
    cinema(b, false);
  });
  b.section(2, [barWall, 0, 0], PI / 2, () => {
    buffet(b);
  });
  b.section(3, [screenWall, 0, 0], -PI / 2, () => {
    envelope(b, D * 2);
    curtains(b);
  });
  b.section(4, [0, 0, 0], 0, () => rig(b));
  b.shadow(2.714, 0, 0.344, 4.52, 0.49);
  furnishings(b);
  awards(b);
  b.finish();
  return b;
}
