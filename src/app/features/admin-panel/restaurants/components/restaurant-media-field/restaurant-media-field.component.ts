import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

/**
 * Drag & drop upload field for one restaurant file.
 * - `tile`: tall dropzone with a centered call to action (logo, cover); shows an image preview.
 * - `row`: compact horizontal bar (menu PDF); shows the file state with open/change/remove.
 */
@Component({
  selector: 'app-admin-restaurant-media-field',
  templateUrl: './restaurant-media-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class AdminRestaurantMediaFieldComponent {
  readonly layout = input<'tile' | 'row'>('tile');
  /** Field label above the dropzone (optional). */
  readonly label = input('');
  readonly required = input(false);
  /** Extra note next to the label, e.g. "(اختياري)". */
  readonly labelNote = input('');
  /** Call to action inside the empty dropzone. */
  readonly title = input('اسحب الملف هنا أو تصفح');
  readonly hint = input('');
  readonly buttonText = input('اختيار ملف');
  readonly icon = input('image');
  readonly accept = input('image/*');
  /** `cover` crops the preview to fill the box; `contain` keeps the whole image (logos). */
  readonly fit = input<'contain' | 'cover'>('contain');
  /** Resolved file URL or a local data URL; empty when there is no file. */
  readonly url = input('');
  /** True while an upload/delete for this file is running. */
  readonly busy = input(false);
  readonly disabled = input(false);

  readonly fileSelected = output<File>();
  readonly remove = output<void>();

  readonly dragging = signal(false);

  readonly locked = computed(() => this.busy() || this.disabled());

  readonly isPdf = computed(() => {
    const url = this.url().toLowerCase();
    return url.startsWith('data:application/pdf') || url.split('?')[0].endsWith('.pdf');
  });

  /** Opening a data: URL in a new tab is blocked by browsers, so only link real files. */
  readonly canOpen = computed(() => !!this.url() && !this.url().startsWith('data:'));

  onFileChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (file) this.fileSelected.emit(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.locked()) this.dragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    const target = event.currentTarget as HTMLElement;
    if (!target.contains(event.relatedTarget as Node | null)) this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (this.locked()) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) this.fileSelected.emit(file);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default.png')) img.src = '/images/default.png';
  }
}
