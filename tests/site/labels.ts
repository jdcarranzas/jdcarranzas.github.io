import type { Locator } from '@playwright/test';

/** Labels of a plot that touch each other or are cut by its edges. */
export const touchingLabels = (plot: Locator) =>
  plot.evaluate((e) => {
    const box = e.getBoundingClientRect();
    const labels = [...e.querySelectorAll('span')].map((span) => ({
      text: span.textContent,
      at: span.getBoundingClientRect(),
    }));
    return [
      ...labels
        .filter(({ at }) => at.left < box.left || at.right > box.right || at.bottom > box.bottom)
        .map(({ text }) => `${text} is cut`),
      ...labels.flatMap(({ text, at }, i) =>
        labels
          .slice(i + 1)
          .filter(
            ({ at: b }) =>
              at.left < b.right &&
              b.left < at.right &&
              at.top + 1 < b.bottom &&
              b.top + 1 < at.bottom,
          )
          .map(({ text: other }) => `${text} / ${other}`),
      ),
    ];
  });
