import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { ConfirmModalState } from '../../models/confirm-modal-state.model';

/**
 * Confirmation dialog — use instead of the native `confirm()`.
 * Keep it in the template and drive it with `[open]`; it animates in and out by itself
 * (native `animate.enter` / `animate.leave` with the shared classes in `src/motion.css`).
 * Close it on `cancelled`, or after the confirmed action finishes (pass `loading` meanwhile).
 */
@Component({
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cancel()' },
})
export class ConfirmModalComponent {
  readonly open = input(false);
  readonly title = input('تأكيد');
  readonly message = input('');
  /** Name of the item the action targets (e.g. the restaurant), shown in its own box. */
  readonly subject = input('');
  readonly subjectIcon = input('');
  readonly confirmText = input('تأكيد');
  readonly cancelText = input('إلغاء');
  readonly icon = input('warning');
  readonly variant = input<'danger' | 'primary'>('danger');
  /** Shows a spinner on the confirm button and blocks closing. */
  readonly loading = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  /**
   * Text shown in the dialog. Frozen once closed, so the leaving dialog doesn't go blank when the
   * parent clears the state its inputs come from.
   */
  readonly content = linkedSignal<ConfirmModalState, ConfirmModalState>({
    source: () => ({
      open: this.open(),
      title: this.title(),
      message: this.message(),
      subject: this.subject(),
      subjectIcon: this.subjectIcon(),
      confirmText: this.confirmText(),
      cancelText: this.cancelText(),
      icon: this.icon(),
      variant: this.variant(),
    }),
    computation: (source, previous) => (source.open || !previous ? source : previous.value),
  });

  readonly isDanger = computed(() => this.content().variant === 'danger');

  confirm(): void {
    if (this.open() && !this.loading()) this.confirmed.emit();
  }

  cancel(): void {
    if (this.open() && !this.loading()) this.cancelled.emit();
  }
}
