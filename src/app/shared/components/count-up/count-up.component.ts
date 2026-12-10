import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
  untracked,
} from '@angular/core';

const REDUCED_MOTION =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

function decimalsOf(n: number): number {
  const fraction = String(n).split('.')[1];
  return fraction ? Math.min(fraction.length, 2) : 0;
}

/**
 * Counts a number up (or down) to its new value whenever it changes — for stat tiles and counters.
 * Formats like the `number` pipe (`1,234`). Non-numeric values are shown as they are.
 * Screen readers get the final value only.
 */
@Component({
  selector: 'app-count-up',
  templateUrl: './count-up.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.aria-label]': 'finalText()', role: 'text' },
})
export class CountUpComponent {
  readonly value = input.required<number | string | null | undefined>();
  /** Animation length in ms. */
  readonly duration = input(600);

  private readonly _target = computed(() => toNumber(this.value()));
  private readonly _current = signal(0);
  private readonly _decimals = computed(() => decimalsOf(this._target() ?? 0));

  readonly text = computed(() =>
    this._target() === null ? String(this.value() ?? '') : this._format(this._current()),
  );
  readonly finalText = computed(() =>
    this._target() === null ? String(this.value() ?? '') : this._format(this._target()!),
  );

  constructor() {
    effect((onCleanup) => {
      const target = this._target();
      if (target === null) return;
      const from = untracked(this._current);
      const duration = untracked(this.duration);
      if (REDUCED_MOTION || from === target || duration <= 0) {
        this._current.set(target);
        return;
      }
      const start = performance.now();
      const tick = (now: number): void => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
        this._current.set(from + (target - from) * eased);
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      let frame = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  private _format(n: number): string {
    const d = this._decimals();
    return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
  }
}
