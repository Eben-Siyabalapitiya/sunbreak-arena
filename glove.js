import * as T from "three";
import { mesh, group, bake, contour } from "./art";
import { cloth } from "./surface";

// The palm is one tapered surface, from the cuff through the knuckle ridge.
// Thumb and fingertips have separate pivots so the wrist leads the movement.
export function supportHand(glove, fingers) {
  const leather = 0x292b2a,
    binding = 0x171918,
    suede = 0x3b3a32,
    thread = 0x8a8269;
  const rings = [
    [-0.194, -0.175, 0.112, 0.044, 0.048],
    [-0.164, -0.166, 0.089, 0.057, 0.067],
    [-0.138, -0.152, 0.061, 0.06, 0.083],
    [-0.117, -0.135, 0.03, 0.053, 0.093],
    [-0.091, -0.122, 0.012, 0.052, 0.102],
    [-0.058, -0.123, 0.001, 0.045, 0.102],
    [-0.018, -0.123, -0.004, 0.036, 0.094],
    [0.015, -0.122, -0.006, 0.029, 0.087],
    [0.032, -0.12, -0.004, 0.018, 0.077],
    [0.038, -0.12, -0.004, 0.001, 0.007],
  ];
  const verts = [],
    indices = [],
    n = 28;
  rings.forEach(([x, y, z, ry, rz], i) => {
    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n,
        ca = Math.cos(a),
        sa = Math.sin(a);
      verts.push(
        x,
        y + ry * Math.sign(ca) * Math.pow(Math.abs(ca), 0.77),
        z + rz * sa,
      );
      const k = i * n + j,
        l = i * n + ((j + 1) % n);
      if (i) indices.push(k - n, l - n, k, k, l - n, l);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(glove, geo, leather, 0, 0, 0);
  // The seam turns with the palm towards the base of the thumb.
  for (let j = 0; j < 2; j++) {
    let seam = [
      [-0.163, -0.17, 0.151],
      [-0.129, -0.14, 0.144],
      [-0.102, -0.118, 0.124],
      [-0.065, -0.112, 0.104],
      [-0.019, -0.118, 0.094],
      [0.003, -0.119, 0.086],
    ];
    contour(
      glove,
      j ? thread : binding,
      seam.map(([x, y, z]) => [x, y + 0.006 * j, z, j ? 0.0008 : 0.002]),
      20,
      6,
    );
  }
  // Soft panel over the outside of the wrist.
  for (let i = 0; i < 3; i++)
    contour(
      glove,
      binding,
      [
        [-0.151 + i * 0.014, -0.205, 0.125, 0.001],
        [-0.152 + i * 0.014, -0.185, 0.151, 0.0025],
        [-0.141 + i * 0.014, -0.157, 0.149 - i * 0.003, 0.002],
        [-0.132 + i * 0.014, -0.137, 0.145 - i * 0.008, 0.001],
      ],
      12,
      6,
    );
  bake(glove, false, cloth);
  for (let j = 0; j < 4; j++) {
    const z = [-0.069, -0.023, 0.022, 0.062][j],
      r = [0.0218, 0.023, 0.021, 0.0182][j];
    const seg = group(glove, 0.008, -0.123, z),
      len = [0.069, 0.077, 0.069, 0.054][j];
    contour(
      seg,
      leather,
      [
        [-0.019, -0.003, 0, r * 0.94],
        [0.012, 0, 0, r * 1.13],
        [len * 0.7, -0.002, 0, r],
        [len, 0.002, 0, r * 0.96],
        [len + 0.013, 0.009, 0, r * 0.74],
      ],
      16,
      12,
    );
    bake(seg, false, cloth);
    const tip = group(seg, len, 0.003);
    contour(
      tip,
      leather,
      [
        [-0.007, -0.003, 0, r * 0.74],
        [0.011, 0.004, 0, r],
        [0.027, 0.019, -0.002, r * 0.899],
        [0.034, 0.054, -0.003, r * 0.835],
        [0.032, 0.08, -0.005, r * 0.74],
        [0.027, 0.094, -0.006, 0.001],
      ],
      18,
      12,
    );
    contour(
      tip,
      binding,
      [
        [0.019, 0.004, r * 0.91, 0.001],
        [0.041, 0.026, r * 0.53, 0.0014],
        [0.045, 0.068, 0.001, 0.0014],
        [0.035, 0.087, -0.004, 0.001],
      ],
      11,
      6,
    );
    bake(tip, false, cloth);
    fingers.push([seg, tip]);
  }
  const thumb = group(glove, -0.128, -0.135, 0.054);
  // The thumb sweeps forward along the side, opposite the four curled fingers.
  contour(
    thumb,
    leather,
    [
      [0.011, -0.042, 0.017, 0.035],
      [0.002, -0.006, 0.013, 0.049],
      [-0.004, 0.025, 0.004, 0.048],
      [-0.002, 0.057, -0.019, 0.039],
      [0.003, 0.088, -0.044, 0.034],
      [0.005, 0.105, -0.066, 0.032],
      [0.005, 0.111, -0.091, 0.03],
      [0.005, 0.112, -0.109, 0.027],
      [0.005, 0.112, -0.121, 0.022],
      [0.005, 0.112, -0.13, 0.015],
      [0.005, 0.112, -0.134, 0.001],
    ],
    32,
    22,
  );
  contour(
    thumb,
    suede,
    [
      [-0.027, 0.004, 0.018, 0.009],
      [-0.036, 0.023, 0.004, 0.013],
      [-0.032, 0.052, -0.016, 0.009],
      [-0.019, 0.075, -0.034, 0.002],
    ],
    17,
    10,
  );
  contour(
    thumb,
    binding,
    [
      [-0.031, 0.017, 0.038, 0.002],
      [-0.035, 0.048, 0.006, 0.002],
      [-0.023, 0.074, -0.019, 0.002],
      [-0.013, 0.108, -0.052, 0.002],
      [-0.015, 0.13, -0.09, 0.002],
      [0.001, 0.138, -0.116, 0.001],
    ],
    22,
    8,
  );
  contour(
    thumb,
    thread,
    [
      [-0.031, 0.02, 0.037, 0.0008],
      [-0.033, 0.048, 0.009, 0.0008],
      [-0.021, 0.074, -0.015, 0.0008],
      [-0.011, 0.11, -0.05, 0.0008],
      [-0.014, 0.132, -0.092, 0.0008],
    ],
    24,
    5,
  );
  contour(
    thumb,
    0x212322,
    [
      [-0.017, 0.098, -0.049, 0.005],
      [-0.022, 0.108, -0.068, 0.012],
      [-0.02, 0.119, -0.092, 0.009],
      [-0.013, 0.121, -0.11, 0.003],
    ],
    14,
    10,
  );
  for (let i = 0; i < 3; i++) {
    const z = -0.049 + i * 0.009;
    contour(
      thumb,
      0x1c1d1b,
      [
        [-0.017, 0.096, z - 0.009, 0.001],
        [-0.024, 0.083, z, 0.0021],
        [-0.025, 0.073, z + 0.014, 0.001],
      ],
      9,
      5,
    );
  }
  bake(thumb, false, cloth);
  return thumb;
}
