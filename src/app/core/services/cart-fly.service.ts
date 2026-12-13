import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

/** Element marked with this attribute receives the ball (the floating cart button). */
const TARGET_SELECTOR = '[data-cart-fly-target]';
const BALL_SIZE = 34;
const DEFAULT_MEAL_IMAGE = '/images/default-meal.webp';
const FLY_MS = 750;

/**
 * "Added to cart" feedback: a round thumbnail of the product jumps from the add button and drops into the
 * floating cart icon (bottom-left), which then pulses. Action-driven (an add succeeded),
 * one-shot, Web Animations API only; skipped under prefers-reduced-motion.
 */
@Injectable({ providedIn: 'root' })
export class CartFlyService {
  private readonly _doc = inject(DOCUMENT);

  /** @param imageUrl product photo shown inside the ball (default meal image without one). */
  fly(from: Element, imageUrl?: string | null): void {
    const win = this._doc.defaultView;
    if (!win || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const target = this._doc.querySelector<HTMLElement>(TARGET_SELECTOR);
    if (!target) return;
    // Start from the actual button inside the host (the host may be wider than the icon).
    const start = (from.querySelector('button') ?? from).getBoundingClientRect();
    const end = target.getBoundingClientRect();
    if (!start.width || !end.width) return;

    const startX = start.left + start.width / 2 - BALL_SIZE / 2;
    const startY = start.top + start.height / 2 - BALL_SIZE / 2;
    const dx = end.left + end.width / 2 - BALL_SIZE / 2 - startX;
    const dy = end.top + end.height / 2 - BALL_SIZE / 2 - startY;

    // Outer moves horizontally (linear), inner vertically (rises, then drops) → an arc.
    const outer = this._doc.createElement('div');
    outer.setAttribute('aria-hidden', 'true');
    Object.assign(outer.style, {
      position: 'fixed',
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${BALL_SIZE}px`,
      height: `${BALL_SIZE}px`,
      zIndex: '60',
      pointerEvents: 'none',
    });
    const ball = this._doc.createElement('div');
    Object.assign(ball.style, {
      width: '100%',
      height: '100%',
      borderRadius: '9999px',
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: '2px solid #fff',
      background: 'linear-gradient(to right, #f97316, #ea580c)',
      boxShadow: '0 4px 12px rgba(234, 88, 12, 0.45)',
    });
    ball.appendChild(this._ballContent(imageUrl));
    outer.appendChild(ball);
    this._doc.body.appendChild(outer);

    // Phase 1 (0 → POP): the ball pops up ON the add button, no travel yet.
    // Phase 2 (POP → 1): it flies — x linear, y rising then falling → an arc into the cart.
    const POP = 0.2;
    outer.animate(
      [
        { transform: 'translateX(0)', offset: 0 },
        { transform: 'translateX(0)', offset: POP, easing: 'linear' },
        { transform: `translateX(${dx}px)`, offset: 1 },
      ],
      { duration: FLY_MS },
    );
    const drop = ball.animate(
      [
        {
          transform: 'translateY(0) scale(0.5) rotate(0deg)',
          opacity: 1,
          offset: 0,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
        {
          transform: 'translateY(0) scale(1.1) rotate(-15deg)',
          opacity: 1,
          offset: POP,
          // Negative first control point: first jumps up, then falls into the cart.
          easing: 'cubic-bezier(0.45, -0.6, 0.85, 0.6)',
        },
        { transform: `translateY(${dy}px) scale(0.45) rotate(25deg)`, opacity: 0.9, offset: 1 },
      ],
      { duration: FLY_MS },
    );

    drop.onfinish = () => {
      outer.remove();
      const icon = target.querySelector('button') ?? target;
      icon.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
        { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    };
    drop.oncancel = () => outer.remove();
  }

  /** Always the product photo; the default meal image when it has none or it fails to load. */
  private _ballContent(imageUrl?: string | null): HTMLElement {
    const img = this._doc.createElement('img');
    img.src = imageUrl || DEFAULT_MEAL_IMAGE;
    img.alt = '';
    Object.assign(img.style, {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      background: '#fff',
    });
    img.onerror = () => {
      img.onerror = null;
      img.src = DEFAULT_MEAL_IMAGE;
    };
    return img;
  }
}
