import type { ColorId } from './storeLogic';

let transitionTimerId: number | null = null;

/**
 * Switches the active site-wide color theme with a smooth, coordinated CSS variable
 * morph across backgrounds, borders, typography, and accent controls.
 */
export function triggerSmoothThemeSwitch(
  nextTheme: ColorId,
  applyState: () => void
): void {
  const root = document.documentElement;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReduced) {
    root.classList.add('theme-transitioning');
    if (transitionTimerId !== null) {
      window.clearTimeout(transitionTimerId);
    }
    transitionTimerId = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
      transitionTimerId = null;
    }, 520);
  }

  root.dataset.theme = nextTheme;
  applyState();
}
