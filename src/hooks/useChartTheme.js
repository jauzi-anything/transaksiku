import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

// Recharts writes colors into SVG attributes, so the palette is read from the
// CSS tokens in index.css (single source of truth) and re-read on theme change.
const read = () => {
  const style = getComputedStyle(document.documentElement);
  const token = (name) => style.getPropertyValue(name).trim();
  const hsl = (name, alpha) => (alpha == null ? `hsl(${token(name)})` : `hsl(${token(name)} / ${alpha})`);
  return {
    in: hsl('--chart-in'),
    out: hsl('--chart-out'),
    grid: hsl('--chart-grid'),
    axis: hsl('--chart-axis'),
    cursor: hsl('--foreground', 0.05),
  };
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const useChartTheme = () => {
  const { resolvedTheme } = useTheme();
  const [palette, setPalette] = useState(read);

  useEffect(() => {
    // next-themes toggles the class before this effect runs.
    setPalette(read());
  }, [resolvedTheme]);

  return { ...palette, animate: !prefersReducedMotion() };
};
