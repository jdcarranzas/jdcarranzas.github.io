/** The logo as dots: same amount, halo and spring as the `Main` board of the canvas. */
export interface Dots {
  count: number;
  /** Where each dot rests, where it is and how fast it moves. */
  homeX: Float32Array;
  homeY: Float32Array;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  alpha: Float32Array;
  /** 1 in the square, which is painted in the accent color. */
  accent: Uint8Array;
}

/** `hit` tells what is at a point of the 100 × 50 drawing: 0 a letter, 1 the square, null nothing. */
export function scatter(
  width: number,
  height: number,
  hit: (x: number, y: number) => 0 | 1 | null,
): Dots {
  // Always the same dots, for a given size.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(6.2832 * random());

  const scale = Math.min((0.72 * width) / 100, (0.8 * height) / 50);
  const left = (width - 100 * scale) / 2;
  const top = (height - 50 * scale) / 2;
  const inner = Math.round(Math.min(6000, Math.max(1600, width * height * 0.03)));
  const halo = Math.round(inner * 0.35);
  const total = inner + halo;
  const homeX = new Float32Array(total);
  const homeY = new Float32Array(total);
  const alpha = new Float32Array(total);
  const accent = new Uint8Array(total);

  let count = 0;
  for (let tries = 0; count < inner && tries < inner * 40; tries++) {
    const x = random() * 100;
    const y = random() * 50;
    const part = hit(x, y);
    if (part === null) continue;
    homeX[count] = left + x * scale;
    homeY[count] = top + y * scale;
    accent[count] = part;
    alpha[count] = 0.55 + random() * 0.45;
    count++;
  }
  const drawn = count;
  for (let i = 0; i < halo && drawn; i++) {
    const near = Math.floor(random() * drawn);
    const distance = scale * (1.2 + 2.2 * random());
    homeX[count] = homeX[near]! + gauss() * distance;
    homeY[count] = homeY[near]! + gauss() * distance;
    accent[count] = accent[near]!;
    alpha[count] = 0.15 + random() * 0.35;
    count++;
  }
  return {
    count,
    homeX,
    homeY,
    x: homeX.slice(),
    y: homeY.slice(),
    vx: new Float32Array(total),
    vy: new Float32Array(total),
    alpha,
    accent,
  };
}

/** One sixtieth of a second: the pointer pushes and a spring pulls back. Returns whether something still moves. */
export function step(
  dots: Dots,
  pointer: { x: number; y: number } | null,
  radius: number,
): boolean {
  const { count, homeX, homeY, x, y, vx, vy } = dots;
  let moving = false;
  for (let i = 0; i < count; i++) {
    const px = x[i]!;
    const py = y[i]!;
    let sx = vx[i]!;
    let sy = vy[i]!;
    if (pointer) {
      const dx = px - pointer.x;
      const dy = py - pointer.y;
      const distance = Math.hypot(dx, dy);
      if (distance < radius && distance > 0.1) {
        const push = (1 - distance / radius) * 2.2;
        sx += (dx / distance) * push;
        sy += (dy / distance) * push;
      }
    }
    sx = (sx + (homeX[i]! - px) * 0.05) * 0.84;
    sy = (sy + (homeY[i]! - py) * 0.05) * 0.84;
    vx[i] = sx;
    vy[i] = sy;
    x[i] = px + sx;
    y[i] = py + sy;
    moving ||=
      Math.abs(sx) + Math.abs(sy) > 0.02 ||
      Math.abs(homeX[i]! - px) + Math.abs(homeY[i]! - py) > 0.3;
  }
  return moving;
}
