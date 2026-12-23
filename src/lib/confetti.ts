import confetti from 'canvas-confetti';

export function fireWinnerConfetti(reducedMotion: boolean): void {
  if (reducedMotion || typeof window === 'undefined') return;
  const colors = ['#D5B16C', '#E8CF99', '#A62E36', '#FFF7E9', '#1D604B'];

  confetti({
    particleCount: 95,
    spread: 75,
    origin: { y: 0.6 },
    colors,
  });

  window.setTimeout(() => {
    confetti({
      particleCount: 45,
      angle: 60,
      spread: 55,
      origin: { x: 0.05, y: 0.65 },
      colors,
    });
    confetti({
      particleCount: 45,
      angle: 120,
      spread: 55,
      origin: { x: 0.95, y: 0.65 },
      colors,
    });
  }, 240);
}
