import * as T from 'three';
import { Workshop, PI, TAU, gold, dark, brass, type XYZ, type Piece } from './reconstruct';
const gilt: Piece = [gold, 'metal'],
  wood: Piece = [0x362320, 'wood'],
  iron: Piece = [dark, 'brushed'];
const sin = Math.sin,
  cos = Math.cos;

function banquetChair(b: Workshop, x: number, z: number, a: number, red = true) {
  const upholstery: Piece = [red ? 0x992038 : 0x075954, 'velvet'];
  const piping: Piece = [red ? 0x701023 : 0x073638, 'velvet'];
  b.local([x, 0, z], a, () => {
    b.shadow(0, 0, 0.49, 0.5, 0.5);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const foot: XYZ = [i * 0.214, 0.006, j * 0.222];
        b.shadow(foot[0], foot[2], 0.058, 0.064, 0.78);
        b.rod(iron, foot, [i * 0.138, 0.425, j * 0.133], 0.012, 0.022, 10);
        b.rod(gilt, foot, [i * 0.2, 0.081, j * 0.206], 0.013, 0.015, 10);
      }
    b.box(upholstery, [0, 0.451, -0.026], [0.451, 0.09, 0.425], 0.043);
    // A bent shell with upholstered front, outer back, channel stitching and welt.
    const shell = (u: number, v: number, t: number): XYZ => {
      const angle = (u - 0.5) * 2.12,
        rounded = Math.pow(Math.abs(2 * u - 1), 9);
      const width = 0.269 + 0.034 * v - 0.017 * rounded * v ** 7;
      const channel = 0.009 * (0.5 + 0.5 * cos(u * TAU * 10)) ** 5;
      const r = width + t + (t < 0 ? channel : channel * 0.12);
      return [r * sin(angle), 0.454 + 0.39 * v - 0.038 * rounded * v ** 9, 0.013 + r * cos(angle) * 0.84];
    };
    const rows = b.compact ? 36 : 72;
    for (const t of [-0.027, 0.023]) b.skin(upholstery, rows, 9, (u, v) => shell(u, v, t));
    b.skin(upholstery, rows, 6, (u, v) => {
      const p = shell(u, 1, -0.027 + 0.05 * v);
      p[1] += 0.011 * sin(PI * v);
      return p;
    });
    for (const u of [0, 1]) b.skin(upholstery, 3, 9, (i, v) => shell(u, v, -0.027 + 0.05 * i));
    b.skin(piping, 16, 1, (u, v) => shell(u, 0, -0.027 + 0.05 * v));
    b.tube(
      piping,
      Array.from({ length: 15 }, (_, i) => shell(i / 14, 1, 0.022)),
      0.0025,
      false,
      18,
    );
  });
}

function armchair(b: Workshop, x: number, a: number) {
  const blue: Piece = [0x026299, 'velvet'],
    deep: Piece = [0x034467, 'velvet'],
    seam: Piece = [0x003657, 'velvet'];
  b.local([x, 0, -2.496], a, () => {
    b.shadow(0, 0, 0.87, 0.79, 0.78);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b.rod(wood, [i * 0.386, 0, j * 0.356], [i * 0.349, 0.34, j * 0.323], 0.025, 0.038, 8);
        b.shadow(i * 0.386, j * 0.356, 0.071, 0.091, 0.8);
      }
    b.box(deep, [0, 0.268, 0.003], [0.89, 0.187, 0.846], 0.052);
    // Crown and compress the seat along the welt instead of a planar box top.
    const segments = b.compact ? 24 : 40;
    const seat = new T.BoxGeometry(0.874, 0.167, 0.792, segments, 8, segments);
    const vertices = seat.getAttribute('position'),
      normals = seat.getAttribute('normal');
    const core = new T.Vector3(0.437 - 0.063, 0.0835 - 0.063, 0.396 - 0.063),
      min = core.clone().negate();
    const point = new T.Vector3(),
      nearest = new T.Vector3(),
      normal = new T.Vector3();
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i);
      nearest.copy(point).clamp(min, core);
      normal.subVectors(point, nearest).normalize();
      point.copy(nearest).addScaledVector(normal, 0.063);
      const { x, y, z } = point;
      const crown = (1 - (x / 0.437) ** 2) * (1 - (z / 0.396) ** 2);
      const pinch = 0.005 * sin(33 * x + 8 * z) * Math.pow(Math.abs(x / 0.437), 7);
      vertices.setXYZ(i, x, y + Math.max(0, y / 0.0835) * (0.026 * crown + pinch), z);
      if (normal.y > 0) {
        normal.x += ((normal.y * 0.052 * x) / 0.437 ** 2) * (1 - (z / 0.396) ** 2);
        normal.z += ((normal.y * 0.052 * z) / 0.396 ** 2) * (1 - (x / 0.437) ** 2);
        normal.normalize();
      }
      normals.setXYZ(i, normal.x, normal.y, normal.z);
    }
    b.add(seat, blue, [0, 0.388, 0.058]);
    b.tube(
      deep,
      [
        [-0.437, 0.402, 0.162],
        [-0.437, 0.402, 0.322],
        [-0.432, 0.402, 0.42],
        [-0.402, 0.402, 0.448],
        [-0.325, 0.402, 0.454],
        [0, 0.403, 0.454],
        [0.325, 0.402, 0.454],
        [0.402, 0.402, 0.448],
        [0.432, 0.402, 0.42],
        [0.437, 0.402, 0.322],
        [0.437, 0.402, 0.162],
      ],
      0.0022,
      false,
      54,
    );
    b.box(deep, [0, 0.733, -0.32], [0.768, 0.93, 0.193], 0.089, [-0.112, 0, 0]);
    b.box(blue, [0, 0.839, -0.222], [0.667, 0.726, 0.148], 0.073, [-0.114, 0, 0]);
    for (const s of [-1, 1]) {
      b.box(blue, [s * 0.39, 0.528, 0.047], [0.136, 0.336, 0.666], 0.047, [0, s * 0.029, 0]);
      b.box(blue, [s * 0.394, 0.675, 0.049], [0.155, 0.079, 0.684], 0.037, [0, s * 0.029, 0]);
      // Flared wings, with a soft piping around the curved perimeter.
      const edge = (u: number, v: number): XYZ => [
        s * (0.353 + 0.052 * v * v + 0.061 * cos(u * TAU)),
        0.625 + 0.586 * v + -0.019 * v * sin(u * TAU),
        -0.215 - 0.055 * v + 0.176 * sin(u * TAU) + 0.081 * v * v,
      ];
      b.skin(blue, 32, 28, (u, t) => {
        if (t <= 0.75) return edge(u, t / 0.75);
        const phi = (t - 0.75) * PI * 2;
        const [x, y, z] = edge(u, 1);
        return [
          s * 0.405 + (x - s * 0.405) * cos(phi),
          1.211 + (y - 1.211) * cos(phi) + 0.036 * sin(phi),
          -0.189 + (z + 0.189) * cos(phi),
        ];
      });
      b.tube(
        deep,
        Array.from({ length: 10 }, (_, i) => edge(0.25, i / 9)),
        0.0022,
      );
      b.tube(
        seam,
        [
          [s * 0.449, 0.657, -0.22],
          [s * 0.462, 0.66, 0.342],
          [s * 0.436, 0.66, 0.392],
          [s * 0.334, 0.66, 0.392],
          [s * 0.323, 0.66, 0.321],
          [s * 0.321, 0.66, -0.16],
        ],
        0.003,
      );
    }
    // The cushion is inflated across both axes. Pinched corners and short folds
    // along its edges keep the silhouette soft at close range.
    b.local(
      [0, 0.573, -0.018],
      0,
      () => {
        const pillow = (u: number, v: number, s: number): XYZ => {
          const a = u * 2 - 1,
            c = v * 2 - 1,
            d = (1 - a * a) * (1 - c * c);
          const folds =
            0.007 * sin(21 * a + c * 3) * c ** 6 +
            0.009 * sin(18 * c + a * 1.9) * a ** 6 +
            0.012 * sin(16 * c + Math.abs(a) * 4) * (a ** 4 - a ** 10);
          return [
            a * (0.253 + 0.017 * c * c),
            c * (0.137 + 0.031 * a * a),
            s * (0.014 + 0.109 * Math.pow(Math.max(0, d), 0.47) + folds) + 0.036 * a * a,
          ];
        };
        for (const s of [-1, 1]) b.skin(blue, 48, 30, (u, v) => pillow(u, v, s));
        for (const i of [0, 1]) {
          b.skin(seam, 48, 2, (u, v) => pillow(u, i, v * 2 - 1));
          b.skin(seam, 2, 30, (u, v) => pillow(i, v, u * 2 - 1));
        }
      },
      -0.22,
    );
  });
}

function placeSetting(b: Workshop, x: number, z: number, yaw: number) {
  const glass: Piece = [0xffffff, 'glass'],
    porcelain: Piece = [0xced2d3, 'lacquer'],
    cloth: Piece = [0xad8064, 'velvet'];
  b.local([x, 0.786, z], yaw, () => {
    b.lathe(
      porcelain,
      [0, 0, 0],
      [
        [0, 0.003],
        [0.09, 0.003],
        [0.123, 0.013],
        [0.136, 0.026],
        [0.134, 0.03],
        [0.1, 0.017],
        [0.081, 0.014],
        [0, 0.014],
      ],
      32,
    );
    b.local([0, 0.052, 0], -0.21, () => {
      b.skin(cloth, 14, 24, (u, v) => {
        const a = v * TAU,
          ruffle = sin(9 * a + u * 1.3) * 0.0035;
        const t = u - 0.5,
          r = 0.023 + 0.045 * t * t + ruffle;
        return [t * 0.206 + 0.008 * cos(a * 3) * t, r * sin(a), r * cos(a)];
      });
      b.rod([0x94563b, 'velvet'], [-0.1, 0, 0], [0.1, 0, 0], 0.024);
      b.rod([0xc3baba, 'metal'], [-0.014, 0, 0], [0.014, 0, 0], 0.029, 0.029, 22);
      for (const side of [-0.014, 0.014])
        b.rod(gilt, [side - 0.002, 0, 0], [side + 0.002, 0, 0], 0.03, 0.03, 22);
    });
    for (const [x, z] of [[-0.168, -0.138]]) {
      b.lathe(
        glass,
        [x, 0, z],
        [
          [0, 0.004],
          [0.039, 0.005],
          [0.04, 0.008],
          [0.033, 0.01],
          [0.009, 0.013],
          [0.004, 0.022],
          [0.003, 0.094],
          [0.009, 0.107],
          [0.032, 0.119],
          [0.044, 0.138],
          [0.046, 0.162],
          [0.041, 0.19],
          [0.034, 0.215],
          [0.032, 0.215],
          [0.039, 0.188],
          [0.042, 0.157],
          [0.04, 0.141],
          [0.029, 0.122],
          [0.001, 0.113],
        ],
        24,
      );
    }
    b.lathe(
      glass,
      [-0.184, 0, -0.036],
      [
        [0, 0.001],
        [0.031, 0.001],
        [0.037, 0.091],
        [0.034, 0.091],
        [0.028, 0.012],
        [0, 0.012],
      ],
      14,
    );
    b.lathe(
      glass,
      [-0.226, 0, 0.027],
      [
        [0, 0.002],
        [0.021, 0.002],
        [0.026, 0.061],
        [0.022, 0.061],
        [0.017, 0.014],
        [0, 0.014],
      ],
      10,
    );
  });
}

export function furnishings(b: Workshop) {
  const tabletop: Piece = [0x342929, 'wood'];
  b.shadow(0, 1.58, 2.77, 1.54, 0.81);
  for (let i = 0; i < 3; i++)
    for (const j of [-1, 1]) {
      const x = (i - 1) * 1.22,
        z = 1.58 + j * 0.317;
      b.box(tabletop, [x, 0.752, z], [1.218, 0.066, 0.632], 0.005);
      for (const u of [-0.567, 0.567]) {
        const px = x + u,
          pz = z + j * 0.264;
        b.box(iron, [px, 0.359, pz], [0.045, 0.718, 0.045]);
        b.shadow(px, pz, 0.075, 0.075, 0.89);
      }
    }
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const x = (i - 2.5) * 0.604;
      banquetChair(
        b,
        x,
        1.58 + side * (0.817 + 0.016 * sin(7 * i)),
        (side === 1 ? 0 : PI) + 0.028 * sin(3.42 * i + side),
        side < 0,
      );
      placeSetting(b, x, 1.58 + side * 0.407, side === 1 ? 0 : PI);
    }
  for (const s of [-1, 1]) {
    banquetChair(b, 2.045 * s, 1.58, (PI * s) / 2);
    b.local([s * 0.801, 0.786, 1.58], 0.065 * s, () => {
      b.box(iron, [0, 0.009, 0], [0.174, 0.018, 0.166], 0.005);
      for (const dx of [-0.063, 0.063]) {
        b.rod(iron, [dx, 0, -0.074], [dx, 0.137, 0], 0.008);
        b.rod(iron, [dx, 0.137, 0], [dx, 0, 0.074], 0.008);
      }
      b.rod(iron, [-0.063, 0.137, 0], [0.063, 0.137, 0], 0.008);
      b.box([0xe5dccb], [0, 0.041, 0], [0.131, 0.046, 0.128], 0.005);
    });
  }
  banquetChair(b, 2.36, -1.34, PI / 2 - 0.28);
  armchair(b, -0.755, 0.115);
  armchair(b, 0.855, -0.103);
  b.shadow(0.05, -2.369, 0.43, 0.42, 0.49);
  b.lathe(
    [0x9a6d52, 'wood'],
    [0.05, 0.573, -2.369],
    [
      [0, 0],
      [0.28, 0],
      [0.292, 0.007],
      [0.292, 0.036],
      [0.286, 0.04],
      [0, 0.04],
    ],
    56,
  );
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = 0.05 + i * 0.156,
        z = -2.369 + j * 0.151;
      b.rod(iron, [x, 0.01, z], [x, 0.577, z], 0.014);
      b.shadow(x, z, 0.043, 0.045, 0.85);
      b.rod(iron, [x, 0.018, z], [0.05, 0.018, -2.369], 0.014);
    }
}

function trophy(b: Workshop) {
  const alloy: Piece = [0xf5dfb1, 'brushed'];
  // Closed cross-sections of the trophy, with continuously varying profiles.
  function sculpt(rows: number[][]) {
    const outline = new T.CatmullRomCurve3(rows.map(([y, x, z]) => new T.Vector3(x, y, z)));
    const section = new T.CatmullRomCurve3(rows.map(([y, , , rx, rz]) => new T.Vector3(rx, y, rz)));
    b.skin(alloy, 36, rows.length * 5, (u, v) => {
      const p = outline.getPoint(v),
        w = section.getPoint(v);
      return [p.x + w.x * sin(u * TAU), p.y, p.z + w.z * cos(u * TAU)];
    });
  }
  b.local([2.046, 0.395, -2.63], -0.28, () => {
    b.lathe(
      gilt,
      [0, 0, 0],
      [
        [0, 0],
        [0.168, 0],
        [0.177, 0.015],
        [0.171, 0.037],
        [0.143, 0.047],
        [0, 0.047],
      ],
      48,
    );
    for (const s of [-1, 1]) {
      sculpt([
        [0.05, s * 0.036, 0.005, 0.033, 0.039],
        [0.16, s * 0.033, 0, 0.031, 0.042],
        [0.34, s * 0.046, -0.024, 0.048, 0.057],
        [0.5, s * 0.048, -0.008, 0.052, 0.054],
        [0.68, s * 0.058, 0, 0.064, 0.086],
        [0.79, s * 0.058, 0, 0.066, 0.084],
      ]);
      b.ball(alloy, [0.037 * s, 0.063, 0.029], [0.037, 0.033, 0.089]);
    }
    sculpt([
      [0.671, 0, 0, 0.089, 0.064],
      [0.745, 0, 0, 0.124, 0.091],
      [0.829, 0, 0, 0.112, 0.078],
      [0.916, 0, 0, 0.128, 0.088],
      [1.047, 0, 0, 0.166, 0.102],
      [1.116, 0, 0, 0.141, 0.083],
      [1.16, 0, 0, 0.066, 0.061],
      [1.215, 0, 0, 0.061, 0.061],
    ]);
    sculpt([
      [1.17, 0, 0.036, 0.034, 0.052],
      [1.192, 0, 0.03, 0.063, 0.076],
      [1.262, 0, 0.011, 0.085, 0.097],
      [1.316, 0, 0, 0.087, 0.099],
      [1.369, 0, -0.006, 0.068, 0.075],
      [1.392, 0, -0.006, 0.034, 0.041],
      [1.396, 0, -0.006, 0.001, 0.001],
    ]);
    for (const s of [-1, 1]) {
      b.ball(alloy, [s * 0.155, 1.066, 0.005], [0.066, 0.088, 0.079]);
      b.ball(alloy, [s * 0.175, 0.992, 0.005], [0.054, 0.129, 0.06], [0, 0, s * 0.104]);
      b.ball(alloy, [s * 0.168, 0.904, 0.019], [0.049, 0.055, 0.057]);
      const y = 0.937 + s * 0.024;
      b.tube(
        alloy,
        [
          [s * 0.181, 0.913, 0.007],
          [s * 0.156, 0.908, 0.064],
          [s * 0.088, y, 0.12],
          [s * 0.018, y + 0.018, 0.136],
        ],
        0.038,
        false,
        20,
      );
      b.ball(alloy, [s * 0.007, y + 0.023, 0.14], [0.044, 0.03, 0.03]);
      b.ball(alloy, [s * 0.085, 1.245, 0.001], [0.009, 0.026, 0.016]);
    }
    b.rod(gilt, [0, 0.26, 0.103], [0, 0.97, 0.135], 0.006, 0.012);
    b.rod(alloy, [-0.073, 0.875, 0.122], [0.073, 0.875, 0.122], 0.011);
  });
}
export function awards(b: Workshop) {
  b.shadow(2.046, -2.63, 0.457, 0.454, 0.79);
  b.lathe(
    [0x221b1d, 'lacquer'],
    [2.046, 0, -2.63],
    [
      [0, 0.006],
      [0.248, 0.006],
      [0.252, 0.051],
      [0.233, 0.057],
      [0.232, 0.366],
      [0.254, 0.39],
      [0, 0.39],
    ],
    48,
  );
  b.rod(gilt, [2.046, 0.359, -2.63], [2.046, 0.397, -2.63], 0.254, 0.254, 48);
  trophy(b);
  for (const [x, z] of [
    [1.45, -2.487],
    [2.28, -1.934],
  ]) {
    b.shadow(x, z, 0.211, 0.214, 0.69);
    b.lathe(
      gilt,
      [x, 0, z],
      [
        [0, 0],
        [0.15, 0],
        [0.15, 0.016],
        [0.132, 0.026],
        [0.061, 0.04],
        [0.034, 0.074],
        [0.016, 0.087],
        [0.016, 0.909],
        [0.032, 0.932],
        [0.026, 0.957],
        [0.016, 0.98],
      ],
      30,
    );
    b.ball(gilt, [x, 1.013, z], [0.056, 0.056, 0.056]);
  }
  b.tube(
    [0x770518, 'velvet'],
    [
      [1.453, 0.943, -2.48],
      [1.563, 0.645, -2.3],
      [1.83, 0.394, -2.063],
      [2.12, 0.593, -1.974],
      [2.276, 0.945, -1.932],
    ],
    0.023,
    false,
    32,
  );
}
