import type { CSSProperties } from "react";
import styles from "./ConfirmationBadge.module.css";

const COLORS = [
  "var(--color-tertiary-500)",
  "var(--color-secondary-500)",
  "var(--color-primary-300)",
  "var(--color-accent-400)",
  "var(--color-secondary-300)",
];

/** Pseudoaleatorio con semilla fija: el confeti sale igual en el servidor y en el cliente. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// 24 partículas que saltan a los lados del check, alternando izquierda y derecha; una de cada
// cuatro es un punto y el resto, trazos.
const PARTICLES = (() => {
  const random = seededRandom(16);
  return Array.from({ length: 24 }, (_, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    const dot = index % 4 === 0;
    const x = side * (32 + random() * 100);
    return {
      width: dot ? 5 : 4,
      height: dot ? 5 : 8 + random() * 6,
      radius: dot ? "50%" : "2px",
      color: COLORS[index % COLORS.length],
      x,
      y: -15 - random() * 66,
      end: x * 1.12,
      fall: 30 + random() * 50,
      rotate: random() * 230,
      rotateEnd: random() * 460 + 180,
      delay: 0.76 + random() * 0.14,
      duration: 0.85 + random() * 0.4,
    };
  });
})();

/** Check verde de cita confirmada con confeti al aparecer. Decorativo: el texto lo anuncia. */
export function ConfirmationBadge() {
  return (
    <div aria-hidden="true" className={styles.stage}>
      <span className={styles.halo}>
        <span className={styles.disk}>
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" fill="none">
            <path
              className={styles.check}
              pathLength={100}
              d="M8 20L16 28L32 11"
              stroke="white"
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </span>
      {PARTICLES.map((particle, index) => (
        <i
          // biome-ignore lint/suspicious/noArrayIndexKey: lista fija que nunca se reordena.
          key={index}
          className={styles.particle}
          style={
            {
              width: particle.width,
              height: particle.height,
              borderRadius: particle.radius,
              background: particle.color,
              "--x": `${particle.x.toFixed(1)}px`,
              "--y": `${particle.y.toFixed(1)}px`,
              "--end": `${particle.end.toFixed(1)}px`,
              "--fall": `${particle.fall.toFixed(1)}px`,
              "--r": `${particle.rotate.toFixed(0)}deg`,
              "--rr": `${particle.rotateEnd.toFixed(0)}deg`,
              "--delay": `${particle.delay.toFixed(2)}s`,
              "--duration": `${particle.duration.toFixed(2)}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
