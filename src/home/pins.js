export const PINS = 14;

// Centre of pin `i` along its side, as a fraction of the chip's size.
export const pinAt = (i) => 0.17 + (i * 0.66) / (PINS - 1);
