import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Confirmation dialog before DELETE /DeliveryCompany/drivers/{id}. */
@Component({
  selector: 'app-delete-driver-dialog',
  templateUrl: './delete-driver-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': '!busy() && cancel.emit()' },
})
export class DeleteDriverDialogComponent {
  readonly name = input('');
  readonly busy = input(false);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
