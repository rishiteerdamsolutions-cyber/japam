// The winding road of the levels world.
export const pathX = (z) => 6.5 * Math.sin(z * 0.0207) + 3.2 * Math.sin(z * 0.0461 + 1.3);
export const pathY = (z) => 1.1 * Math.sin(z * 0.0231 + 0.6);
