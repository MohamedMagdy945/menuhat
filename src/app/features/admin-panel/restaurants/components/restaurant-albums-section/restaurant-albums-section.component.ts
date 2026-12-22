import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ToastService } from '../../../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { RestaurantAlbum } from '../../../../restaurants/models/restaurant-album.model';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { AdminAlbumsService } from '../../admin-albums.service';
import { apiErrorMessage, readFileAsDataUrl } from '../../restaurant-form.utils';
import { RestaurantPageStore } from '../../restaurant-page.store';
import { AdminRestaurantMediaFieldComponent } from '../restaurant-media-field/restaurant-media-field.component';

const PAGE_SIZE = 24;
const MAX_IMAGE_MB = 5;

/**
 * "الألبومات" tab of the restaurant page (`/admin/restaurants/:serial/edit/albums`).
 * - Lists albums via GET /Admin/GetAlbumsByMenu/{menuId}
 * - Creates / edits albums via POST /Admin/AddAlbum/{menuId} & PUT /Admin/UpdateAlbum/{id}
 * - Deletes one or more albums via DELETE /Admin/DeleteAlbums
 * - Views an album's images via GET /Admin/GetAlbumImages/{albumId}?Page=&PageSize=
 * - Uploads images via POST /Admin/AddAlbumImages/{id}
 * - Deletes one or more images via DELETE /Admin/DeleteAlbumImages/{albumId}
 */
@Component({
  selector: 'app-restaurant-albums-section',
  imports: [
    ReactiveFormsModule,
    ConfirmModalComponent,
    FormInputComponent,
    LoadingButtonComponent,
    AdminRestaurantMediaFieldComponent,
  ],
  templateUrl: './restaurant-albums-section.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class RestaurantAlbumsSectionComponent {
  private readonly _albumsService = inject(AdminAlbumsService);
  private readonly _toast = inject(ToastService);
  readonly store = inject(RestaurantPageStore);

  // ---------- Albums list ----------
  readonly albums = signal<RestaurantAlbum[]>([]);
  readonly isLoadingAlbums = signal(true);
  readonly albumsError = signal(false);
  readonly brokenThumbs = signal<ReadonlySet<number>>(new Set());

  /** Selected album IDs for bulk delete. */
  readonly selectedAlbumIds = signal<ReadonlySet<number>>(new Set());
  readonly deletingAlbums = signal(false);
  readonly pendingDeleteAlbumIds = signal<number[]>([]);

  // ---------- Selected album & its images ----------
  readonly activeAlbumId = signal<number | null>(null);
  readonly activeAlbum = computed(
    () => this.albums().find((a) => a.id === this.activeAlbumId()) ?? null,
  );
  readonly images = signal<string[]>([]);
  readonly imagesPage = signal(1);
  readonly imagesTotalPages = signal(1);
  readonly imagesTotalCount = signal(0);
  readonly isLoadingImages = signal(false);
  readonly imagesError = signal(false);
  readonly uploadingImages = signal(false);

  /** Original backend image paths selected for bulk delete. */
  readonly selectedImages = signal<ReadonlySet<string>>(new Set());
  readonly deletingImages = signal(false);
  readonly pendingDeleteImages = signal<string[]>([]);

  /** Index inside `images()` currently opened in the full-screen viewer. */
  readonly viewerIndex = signal<number | null>(null);

  readonly imageUrls = computed(() => this.images().map((p) => resolveAdminFileUrl(p)));
  readonly hasMoreImages = computed(() => this.imagesPage() < this.imagesTotalPages());
  readonly viewerUrl = computed(() => {
    const idx = this.viewerIndex();
    return idx === null ? null : (this.imageUrls()[idx] ?? null);
  });

  // ---------- Create / Edit album modal ----------
  readonly formOpen = signal(false);
  readonly editingAlbum = signal<RestaurantAlbum | null>(null);
  readonly savingAlbum = signal(false);
  /** Thumbnail preview URL: server URL when editing unchanged, or data URL when a new file is picked. */
  readonly formThumbPreview = signal('');
  /** New thumbnail data URL (empty when untouched or cleared). */
  readonly formThumbDataUrl = signal('');
  /** Additional images queued when creating a new album. */
  readonly formNewImages = signal<string[]>([]);

  readonly albumForm = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
  });

  readonly deleteAlbumsTitle = computed(() =>
    this.pendingDeleteAlbumIds().length > 1 ? 'حذف الألبومات المحددة' : 'حذف الألبوم',
  );
  readonly deleteAlbumsMessage = computed(() => {
    const ids = this.pendingDeleteAlbumIds();
    if (ids.length === 1) {
      const target = this.albums().find((a) => a.id === ids[0]);
      const name = target ? this.albumTitle(target) : `#${ids[0]}`;
      return `هل أنت متأكد من حذف ألبوم "${name}"؟ لا يمكن التراجع عن هذا الإجراء.`;
    }
    return `هل أنت متأكد من حذف ${ids.length} ألبومات؟ لا يمكن التراجع عن هذا الإجراء.`;
  });

  readonly deleteImagesTitle = computed(() =>
    this.pendingDeleteImages().length > 1 ? 'حذف الصور المحددة' : 'حذف الصورة',
  );
  readonly deleteImagesMessage = computed(() => {
    const count = this.pendingDeleteImages().length;
    return count === 1
      ? 'هل أنت متأكد من حذف هذه الصورة نهائياً؟'
      : `هل أنت متأكد من حذف ${count} صور نهائياً؟`;
  });

  readonly allImagesSelected = computed(
    () => this.images().length > 0 && this.selectedImages().size === this.images().length,
  );

  readonly customAlbumsCount = computed(
    () => this.albums().filter((a) => this.isEditableAlbum(a)).length,
  );

  private _albumsRequest?: Subscription;
  private _imagesRequest?: Subscription;

  constructor() {
    effect(() => {
      if (this.store.ready()) untracked(() => this.loadAlbums());
    });

    inject(DestroyRef).onDestroy(() => {
      this._albumsRequest?.unsubscribe();
      this._imagesRequest?.unsubscribe();
    });
  }

  albumTitle(album: RestaurantAlbum): string {
    if (album.albumType === 1) return 'صور الملف الشخصي';
    if (album.albumType === 2) return 'صور الغلاف';
    return album.name?.trim() || `ألبوم #${album.id}`;
  }

  albumTypeLabel(album: RestaurantAlbum): string {
    if (album.albumType === 1) return 'ملف شخصي';
    if (album.albumType === 2) return 'غلاف';
    return 'ألبوم مخصص';
  }

  /** System albums (1 = profile, 2 = cover) are usually protected by the backend (409). */
  isEditableAlbum(album: RestaurantAlbum): boolean {
    return album.albumType === 0;
  }

  albumThumbUrl(album: RestaurantAlbum): string {
    if (this.brokenThumbs().has(album.id) || !album.thumbnail) return '';
    return resolveAdminFileUrl(album.thumbnail);
  }

  onThumbError(albumId: number): void {
    this.brokenThumbs.update((set) => new Set(set).add(albumId));
  }

  // ---------- Load albums ----------
  loadAlbums(): void {
    const menuId = this.store.menuId();
    if (!menuId) return;

    this._albumsRequest?.unsubscribe();
    this.isLoadingAlbums.set(true);
    this.albumsError.set(false);

    this._albumsRequest = this._albumsService.getAlbumsByMenu(menuId).subscribe({
      next: (list) => {
        const customAlbums = list.filter((a) => a.albumType === 0);
        this.brokenThumbs.set(new Set());
        this.albums.set(customAlbums);
        this.store.albumsCount.set(customAlbums.length);
        // Drop selections for albums that no longer exist.
        this.selectedAlbumIds.update((set) => {
          const valid = new Set(customAlbums.map((a) => a.id));
          return new Set([...set].filter((id) => valid.has(id)));
        });
        const currentId = this.activeAlbumId();
        if (currentId !== null && !customAlbums.some((a) => a.id === currentId)) {
          this.backToAlbums();
        }
        this.isLoadingAlbums.set(false);
      },
      error: (err) => {
        console.error('Failed to load restaurant albums:', err);
        this.isLoadingAlbums.set(false);
        this.albumsError.set(true);
      },
    });
  }

  // ---------- Open / Close album images ----------
  openAlbum(album: RestaurantAlbum): void {
    this.activeAlbumId.set(album.id);
    this.images.set([]);
    this.imagesPage.set(1);
    this.imagesTotalPages.set(1);
    this.imagesTotalCount.set(album.imagesCount ?? 0);
    this.selectedImages.set(new Set());
    this.viewerIndex.set(null);
    this.loadImages(1);
  }

  backToAlbums(): void {
    this._imagesRequest?.unsubscribe();
    this.activeAlbumId.set(null);
    this.images.set([]);
    this.selectedImages.set(new Set());
    this.viewerIndex.set(null);
    this.imagesError.set(false);
  }

  loadImages(page: number): void {
    const albumId = this.activeAlbumId();
    if (albumId === null) return;

    this._imagesRequest?.unsubscribe();
    this.isLoadingImages.set(true);
    this.imagesError.set(false);

    this._imagesRequest = this._albumsService.getAlbumImages(albumId, page, PAGE_SIZE).subscribe({
      next: (res) => {
        const items = res.items ?? [];
        this.images.update((current) => (page === 1 ? items : [...current, ...items]));
        this.imagesPage.set(page);
        this.imagesTotalPages.set(Math.max(res.totalPages, 1));
        this.imagesTotalCount.set(res.totalCount);
        this.isLoadingImages.set(false);
      },
      error: (err) => {
        console.error('Failed to load album images:', err);
        this.isLoadingImages.set(false);
        this.imagesError.set(true);
      },
    });
  }

  loadMoreImages(): void {
    if (this.isLoadingImages() || !this.hasMoreImages()) return;
    this.loadImages(this.imagesPage() + 1);
  }

  // ---------- Create / Edit album modal ----------
  openCreateModal(): void {
    this.editingAlbum.set(null);
    this.albumForm.reset({ name: '' });
    this.formThumbPreview.set('');
    this.formThumbDataUrl.set('');
    this.formNewImages.set([]);
    this.formOpen.set(true);
  }

  openEditModal(album: RestaurantAlbum, event?: Event): void {
    event?.stopPropagation();
    this.editingAlbum.set(album);
    this.albumForm.reset({ name: album.name?.trim() ?? '' });
    this.formThumbPreview.set(album.thumbnail ? resolveAdminFileUrl(album.thumbnail) : '');
    this.formThumbDataUrl.set('');
    this.formNewImages.set([]);
    this.formOpen.set(true);
  }

  closeFormModal(): void {
    if (this.savingAlbum()) return;
    this.formOpen.set(false);
  }

  async onFormThumbSelected(file: File): Promise<void> {
    if (!this.validateImageFile(file)) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      this.formThumbDataUrl.set(dataUrl);
      this.formThumbPreview.set(dataUrl);
    } catch {
      this._toast.error('تعذر قراءة الصورة');
    }
  }

  removeFormThumb(): void {
    this.formThumbDataUrl.set('');
    this.formThumbPreview.set('');
  }

  async onFormNewImagesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;

    const valid = files.filter((f) => this.validateImageFile(f));
    if (!valid.length) return;

    try {
      const dataUrls = await Promise.all(valid.map((f) => readFileAsDataUrl(f)));
      this.formNewImages.update((list) => [...list, ...dataUrls]);
    } catch {
      this._toast.error('تعذر قراءة بعض الصور');
    }
  }

  removeFormNewImage(index: number): void {
    this.formNewImages.update((list) => list.filter((_, i) => i !== index));
  }

  saveAlbum(): void {
    if (this.savingAlbum()) return;
    if (this.albumForm.invalid) {
      this.albumForm.markAllAsTouched();
      this._toast.warning('أدخل اسم الألبوم (حرفان على الأقل)');
      return;
    }

    const name = this.albumForm.getRawValue().name.trim();
    const thumbDataUrl = this.formThumbDataUrl();
    const editing = this.editingAlbum();

    if (editing) {
      this.savingAlbum.set(true);
      this._albumsService
        .updateAlbum(editing.id, {
          name,
          ...(thumbDataUrl ? { thumbnail: { base64String: thumbDataUrl } } : {}),
        })
        .subscribe({
          next: () => {
            this.savingAlbum.set(false);
            this.formOpen.set(false);
            this._toast.success('تم تحديث الألبوم بنجاح');
            this.loadAlbums();
          },
          error: (err) => {
            console.error('Failed to update album:', err);
            this.savingAlbum.set(false);
            const fallback =
              err?.status === 409 ? 'لا يمكن تعديل هذا الألبوم' : 'تعذر تحديث الألبوم';
            this._toast.error(apiErrorMessage(err, fallback));
          },
        });
      return;
    }

    const newImages = this.formNewImages();
    const resolvedThumb = thumbDataUrl || newImages[0] || '';
    const resolvedImages = newImages.length ? newImages : resolvedThumb ? [resolvedThumb] : [];

    if (!resolvedThumb || !resolvedImages.length) {
      this._toast.warning('اختر صورة واحدة على الأقل للألبوم');
      return;
    }

    this.savingAlbum.set(true);
    this._albumsService
      .addAlbum(this.store.menuId(), {
        name,
        thumbnail: { base64String: resolvedThumb },
        images: resolvedImages.map((base64String) => ({ base64String })),
      })
      .subscribe({
        next: () => {
          this.savingAlbum.set(false);
          this.formOpen.set(false);
          this._toast.success('تمت إضافة الألبوم بنجاح');
          this.loadAlbums();
        },
        error: (err) => {
          console.error('Failed to add album:', err);
          this.savingAlbum.set(false);
          this._toast.error(apiErrorMessage(err, 'تعذر إضافة الألبوم'));
        },
      });
  }

  // ---------- Upload images into active album ----------
  async onUploadImagesSelected(event: Event): Promise<void> {
    const albumId = this.activeAlbumId();
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!albumId || !files.length || this.uploadingImages()) return;

    const valid = files.filter((f) => this.validateImageFile(f));
    if (!valid.length) return;

    let dataUrls: string[];
    try {
      dataUrls = await Promise.all(valid.map((f) => readFileAsDataUrl(f)));
    } catch {
      this._toast.error('تعذر قراءة الصور المختارة');
      return;
    }

    this.uploadingImages.set(true);
    this._albumsService
      .addAlbumImages(albumId, {
        images: dataUrls.map((base64String) => ({ base64String })),
      })
      .subscribe({
        next: () => {
          this.uploadingImages.set(false);
          this._toast.success(
            dataUrls.length === 1
              ? 'تمت إضافة الصورة بنجاح'
              : `تمت إضافة ${dataUrls.length} صور بنجاح`,
          );
          this.loadImages(1);
          this.loadAlbums();
        },
        error: (err) => {
          console.error('Failed to upload album images:', err);
          this.uploadingImages.set(false);
          this._toast.error(apiErrorMessage(err, 'تعذر رفع الصور'));
        },
      });
  }

  // ---------- Select / Delete albums ----------
  toggleAlbumSelection(albumId: number, event?: Event): void {
    event?.stopPropagation();
    this.selectedAlbumIds.update((set) => {
      const next = new Set(set);
      if (next.has(albumId)) next.delete(albumId);
      else next.add(albumId);
      return next;
    });
  }

  clearAlbumSelection(): void {
    this.selectedAlbumIds.set(new Set());
  }

  askDeleteAlbum(albumId: number, event?: Event): void {
    event?.stopPropagation();
    if (this.deletingAlbums()) return;
    this.pendingDeleteAlbumIds.set([albumId]);
  }

  askDeleteSelectedAlbums(): void {
    const ids = [...this.selectedAlbumIds()];
    if (!ids.length || this.deletingAlbums()) return;
    this.pendingDeleteAlbumIds.set(ids);
  }

  confirmDeleteAlbums(): void {
    const ids = this.pendingDeleteAlbumIds();
    if (!ids.length || this.deletingAlbums()) return;

    this.deletingAlbums.set(true);
    this._albumsService.deleteAlbums(ids).subscribe({
      next: () => {
        this.deletingAlbums.set(false);
        this.pendingDeleteAlbumIds.set([]);
        this.selectedAlbumIds.update((set) => {
          const next = new Set(set);
          ids.forEach((id) => next.delete(id));
          return next;
        });
        this._toast.success(ids.length === 1 ? 'تم حذف الألبوم' : 'تم حذف الألبومات المحددة');
        this.loadAlbums();
      },
      error: (err) => {
        console.error('Failed to delete albums:', err);
        this.deletingAlbums.set(false);
        this.pendingDeleteAlbumIds.set([]);
        const fallback =
          err?.status === 409 ? 'لا يمكن حذف أحد الألبومات المحددة' : 'تعذر حذف الألبوم';
        this._toast.error(apiErrorMessage(err, fallback));
      },
    });
  }

  // ---------- Select / Delete images ----------
  toggleImageSelection(path: string, event?: Event): void {
    event?.stopPropagation();
    this.selectedImages.update((set) => {
      const next = new Set(set);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  toggleAllImages(): void {
    if (this.allImagesSelected()) {
      this.selectedImages.set(new Set());
    } else {
      this.selectedImages.set(new Set(this.images()));
    }
  }

  askDeleteImage(path: string, event?: Event): void {
    event?.stopPropagation();
    if (this.deletingImages()) return;
    this.pendingDeleteImages.set([path]);
  }

  askDeleteSelectedImages(): void {
    const list = [...this.selectedImages()];
    if (!list.length || this.deletingImages()) return;
    this.pendingDeleteImages.set(list);
  }

  confirmDeleteImages(): void {
    const albumId = this.activeAlbumId();
    const targets = this.pendingDeleteImages();
    if (!albumId || !targets.length || this.deletingImages()) return;

    this.deletingImages.set(true);
    this._albumsService.deleteAlbumImages(albumId, targets).subscribe({
      next: () => {
        this.deletingImages.set(false);
        this.pendingDeleteImages.set([]);
        const removed = new Set(targets);
        this.images.update((list) => list.filter((p) => !removed.has(p)));
        this.imagesTotalCount.update((n) => Math.max(n - targets.length, 0));
        this.selectedImages.update((set) => new Set([...set].filter((p) => !removed.has(p))));
        this.viewerIndex.set(null);
        this._toast.success(targets.length === 1 ? 'تم حذف الصورة' : 'تم حذف الصور المحددة');
        this.loadAlbums();
      },
      error: (err) => {
        console.error('Failed to delete album images:', err);
        this.deletingImages.set(false);
        this.pendingDeleteImages.set([]);
        this._toast.error(apiErrorMessage(err, 'تعذر حذف الصور'));
      },
    });
  }

  // ---------- Full-screen viewer ----------
  openViewer(index: number): void {
    this.viewerIndex.set(index);
  }

  closeViewer(): void {
    this.viewerIndex.set(null);
  }

  stepViewer(delta: number): void {
    const idx = this.viewerIndex();
    const count = this.imageUrls().length;
    if (idx === null || count === 0) return;
    this.viewerIndex.set((idx + delta + count) % count);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.viewerIndex() !== null) {
      if (event.key === 'Escape') this.closeViewer();
      else if (event.key === 'ArrowLeft') this.stepViewer(1);
      else if (event.key === 'ArrowRight') this.stepViewer(-1);
      return;
    }
    if (this.formOpen() && event.key === 'Escape' && !this.savingAlbum()) {
      this.closeFormModal();
    }
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default.png')) img.src = '/images/default.png';
  }

  private validateImageFile(file: File): boolean {
    if (!file.type.startsWith('image/')) {
      this._toast.warning(`الملف "${file.name}" ليس صورة`);
      return false;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      this._toast.warning(`حجم "${file.name}" يجب ألا يزيد عن ${MAX_IMAGE_MB} ميجابايت`);
      return false;
    }
    return true;
  }
}
