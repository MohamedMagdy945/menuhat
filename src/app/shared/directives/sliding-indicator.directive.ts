import {
  DestroyRef,
  Directive,
  ElementRef,
  Renderer2,
  afterNextRender,
  inject,
  input,
} from '@angular/core';

/**
 * Segmented controls / tab bars: one pill that slides to the active item instead of each item
 * painting its own background. Put it on the container; the active child is the one with
 * `aria-selected="true"` (tabs) or `aria-pressed="true"` (toggle buttons). Inactive items must have
 * a transparent background, and the active one should drop its own background (the pill is it).
 *
 *   <div role="tablist" appSlidingIndicator="bg-white shadow-xs rounded-xl">…</div>
 *
 * Movement is driven by state (the selection changing), never by hover.
 */
@Directive({
  selector: '[appSlidingIndicator]',
  host: { class: 'relative isolate' },
})
export class SlidingIndicatorDirective {
  /** Tailwind classes of the pill (background, radius, shadow). */
  readonly appSlidingIndicator = input('bg-white shadow-xs rounded-xl');

  private readonly _host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly _renderer = inject(Renderer2);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const pill: HTMLElement = this._renderer.createElement('span');
      pill.setAttribute('aria-hidden', 'true');
      pill.className = `motion-indicator pointer-events-none absolute left-0 top-0 -z-10 ${this.appSlidingIndicator()}`;
      this._host.prepend(pill);

      let animate = false;
      const place = (): void => {
        const active = this._host.querySelector<HTMLElement>(
          ':scope > [aria-selected="true"], :scope > [aria-pressed="true"]',
        );
        pill.classList.toggle('motion-indicator-ready', animate);
        if (!active) {
          pill.style.opacity = '0';
          return;
        }
        pill.style.opacity = '1';
        pill.style.width = `${active.offsetWidth}px`;
        pill.style.height = `${active.offsetHeight}px`;
        pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
      };

      // First placement and resizes jump; selection changes slide.
      place();
      const mutations = new MutationObserver(() => {
        animate = true;
        place();
      });
      mutations.observe(this._host, {
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-selected', 'aria-pressed'],
        childList: true,
      });
      const resize = new ResizeObserver(() => {
        animate = false;
        place();
      });
      resize.observe(this._host);

      destroyRef.onDestroy(() => {
        mutations.disconnect();
        resize.disconnect();
        pill.remove();
      });
    });
  }
}
