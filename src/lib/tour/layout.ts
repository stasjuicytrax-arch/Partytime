// Keep the screen, seating and banquet table fixed when adjusting the entrance wall.
// Measurements are approximate, in metres. The bar's local X runs along world -Z.
export const barWall = -3.33;
export const screenWall = 2.85;
export const width = screenWall - barWall;
export const centreX = (screenWall + barWall) / 2;
export const bar = { centre: -0.53, length: 4.08, sconce: 1.62, light: 0.53 };
export const entrance = { centre: 2.13, width: 0.91, height: 2.12, opening: 1.14, depth: 0.47, step: 0.14 };
