// Dynamic import of canvas-confetti
export const triggerConfetti = async (buttonSelector: string = ".cta-button") => {
  const button = document.querySelector(buttonSelector);
  if (!button) return;

  // Dynamically import confetti only when needed
  const confettiModule = await import("canvas-confetti");
  const confetti = confettiModule.default;

  const rect = button.getBoundingClientRect();
  const x = (rect.left + rect.width / 2) / window.innerWidth;
  const y = (rect.top + rect.height / 2) / window.innerHeight;

  // Common confetti colors
  const colors = [
    "#FF5733",
    "#33FF57",
    "#3357FF",
    "#FF33F5",
    "#FFD700",
    "#6B46FF",
  ];

  // Common confetti settings
  const commonSettings = {
    colors,
    ticks: 130,
    disableForReducedMotion: true,
    scalar: 0.6,
    gravity: 0.65,
    decay: 0.87,
    startVelocity: 20,
  };

  // Center burst
  confetti({
    particleCount: 15,
    spread: 120,
    origin: { x, y: y + 0.05 },
    ...commonSettings,
  });

  // Left side burst
  confetti({
    particleCount: 12,
    angle: 60,
    spread: 70,
    origin: { x: x - 0.03, y: y + 0.05 },
    ...commonSettings,
  });

  // Right side burst
  confetti({
    particleCount: 12,
    angle: 120,
    spread: 70,
    origin: { x: x + 0.03, y: y + 0.05 },
    ...commonSettings,
  });

  // Bottom burst
  confetti({
    particleCount: 10,
    angle: 90,
    spread: 60,
    origin: { x, y: y + 0.07 },
    ...commonSettings,
  });
}; 