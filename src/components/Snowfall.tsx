import { useMemo } from 'react';
import { useTambola } from '../context/TambolaContext';

const FLAKES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: (i * 4.7 + (i % 3) * 1.9) % 100,
  size: 10 + (i % 4) * 4,
  duration: 13 + (i % 7) * 2.8,
  delay: -(i * 1.7),
  opacity: 0.25 + (i % 4) * 0.14,
  glyph: i % 3 === 0 ? '❄' : '•',
}));

export function Snowfall() {
  const { reducedMotion } = useTambola();

  const items = useMemo(() => FLAKES, []);
  if (reducedMotion) return null;

  return (
    <div className="no-print fixed inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true">
      {items.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            fontSize: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            opacity: f.opacity,
          }}
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
}
