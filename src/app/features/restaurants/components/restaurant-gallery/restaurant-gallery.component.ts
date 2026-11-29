import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { environment } from '../../../../core/environments/environment';
import { RestaurantAlbum } from '../../models/restaurant-album.model';
import { RestaurantAlbumsService } from '../../services/restaurant-albums.service';

const PAGE_SIZE = 20;

/**
 * "الصور" tab of the restaurant page: album tiles (GET /Albums/menu/{menuId}) and the selected
 * album's images (GET /Albums/{albumId}/images, paged with "load more"), with a full-screen viewer.
 */
@Component({
  selector: 'app-restaurant-gallery',
  templateUrl: './restaurant-gallery.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class RestaurantGalleryComponent {
  private readonly _albumsService = inject(RestaurantAlbumsService);

  /** The restaurant's menu id (`main.id`). */
  readonly menuId = input.required<number>();

  readonly albums = signal<RestaurantAlbum[]>([]);
  readonly isAlbumsLoading = signal(true);
  readonly albumsError = signal<string | null>(null);

  readonly selectedAlbumId = signal<number | null>(null);
  readonly images = signal<string[]>([]);
  readonly imagesPage = signal(1);
  readonly imagesTotalPages = signal(1);
  readonly isImagesLoading = signal(false);
  readonly imagesError = signal<string | null>(null);

  /** Index in `images()` shown in the viewer; null = closed. */
  readonly viewerIndex = signal<number | null>(null);

  readonly selectedAlbum = computed(
    () => this.albums().find((a) => a.id === this.selectedAlbumId()) ?? null,
  );
  readonly imageUrls = computed(() => this.images().map(resolveImageUrl));
  readonly hasMoreImages = computed(() => this.imagesPage() < this.imagesTotalPages());
  readonly viewerUrl = computed(() => {
    const index = this.viewerIndex();
    return index === null ? null : (this.imageUrls()[index] ?? null);
  });

  private _albumsRequest?: Subscription;
  private _imagesRequest?: Subscription;

  constructor() {
    effect(() => {
      const menuId = this.menuId();
      untracked(() => this.loadAlbums(menuId));
    });

    inject(DestroyRef).onDestroy(() => {
      this._albumsRequest?.unsubscribe();
      this._imagesRequest?.unsubscribe();
    });
  }

  albumTitle(album: RestaurantAlbum): string {
    if (album.albumType === 1) return 'صور الملف الشخصي';
    if (album.albumType === 2) return 'صور الغلاف';
    return album.name?.trim() || 'ألبوم';
  }

  albumThumb(album: RestaurantAlbum): string {
    return album.thumbnail ? resolveImageUrl(album.thumbnail) : '/images/default.png';
  }

  reloadAlbums(): void {
    this.loadAlbums(this.menuId());
  }

  selectAlbum(albumId: number): void {
    if (this.selectedAlbumId() === albumId && !this.imagesError()) return;
    this.selectedAlbumId.set(albumId);
    this.images.set([]);
    this.imagesTotalPages.set(1);
    this.loadImages(1);
  }

  loadMore(): void {
    if (this.isImagesLoading() || !this.hasMoreImages()) return;
    this.loadImages(this.imagesPage() + 1);
  }

  retryImages(): void {
    this.loadImages(this.images().length ? this.imagesPage() + 1 : 1);
  }

  openViewer(index: number): void {
    this.viewerIndex.set(index);
  }

  closeViewer(): void {
    this.viewerIndex.set(null);
  }

  /** RTL: "next" moves to the following image (shown on the left). */
  step(delta: number): void {
    const index = this.viewerIndex();
    const count = this.imageUrls().length;
    if (index === null || count === 0) return;
    this.viewerIndex.set((index + delta + count) % count);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.viewerIndex() === null) return;
    if (event.key === 'Escape') this.closeViewer();
    else if (event.key === 'ArrowLeft') this.step(1);
    else if (event.key === 'ArrowRight') this.step(-1);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default.png')) img.src = '/images/default.png';
  }

  private loadAlbums(menuId: number): void {
    this._albumsRequest?.unsubscribe();
    this._imagesRequest?.unsubscribe();
    this.isAlbumsLoading.set(true);
    this.albumsError.set(null);
    this.albums.set([]);
    this.selectedAlbumId.set(null);
    this.images.set([]);
    this.viewerIndex.set(null);

    this._albumsRequest = this._albumsService.getAlbums(menuId).subscribe({
      next: (albums) => {
        const withImages = albums.filter((a) => a.imagesCount > 0);
        this.albums.set(withImages);
        this.isAlbumsLoading.set(false);
        if (withImages.length) this.selectAlbum(withImages[0].id);
      },
      error: (error: unknown) => {
        console.error('Failed to load albums:', error);
        this.albumsError.set('تعذر تحميل الصور. يرجى المحاولة مرة أخرى.');
        this.isAlbumsLoading.set(false);
      },
    });
  }

  private loadImages(page: number): void {
    const albumId = this.selectedAlbumId();
    if (albumId === null) return;

    this._imagesRequest?.unsubscribe();
    this.isImagesLoading.set(true);
    this.imagesError.set(null);

    this._imagesRequest = this._albumsService.getAlbumImages(albumId, page, PAGE_SIZE).subscribe({
      next: (res) => {
        const items = res.items ?? [];
        this.images.update((current) => (page === 1 ? items : [...current, ...items]));
        this.imagesPage.set(page);
        this.imagesTotalPages.set(Math.max(res.totalPages, 1));
        this.isImagesLoading.set(false);
      },
      error: (error: unknown) => {
        console.error('Failed to load album images:', error);
        this.imagesError.set('تعذر تحميل صور الألبوم.');
        this.isImagesLoading.set(false);
      },
    });
  }
}

/** Absolute URLs as-is; /UploadedFiles & /DefaultImages from FILES_ORIGIN; others under filesUrl. */
function resolveImageUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (clean.startsWith('/UploadedFiles') || clean.startsWith('/DefaultImages')) {
    return `${FILES_ORIGIN}${encodeURI(clean)}`;
  }
  return `${environment.filesUrl}${encodeURI(clean)}`;
}
