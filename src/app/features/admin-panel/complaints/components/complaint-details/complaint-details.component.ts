import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toAdminComplaintRow } from '../../admin-complaint.utils';
import { AdminComplaintsService } from '../../admin-complaints.service';
import { AdminComplaint } from '../../models/admin-complaint.model';
import { AdminComplaintStatus } from '../../models/admin-complaint-status.model';

/**
 * Admin complaint details page — `/admin/complaints/:id`.
 * The list passes the complaint in the router state; opened directly it falls back to
 * GET /SupportComplaints/GetSupportComplaint/{id}. Images: GET /Admin/GetSupportComplaintImages?ComplaintId.
 */
@Component({
  selector: 'app-admin-complaint-details',
  imports: [DatePipe, RouterLink],
  templateUrl: './complaint-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminComplaintDetailsComponent {
  private readonly _service = inject(AdminComplaintsService);
  private readonly _router = inject(Router);

  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly complaint = signal<AdminComplaint | null>(this.readNavigationComplaint());
  readonly isLoading = signal(false);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);

  private readonly _statuses = signal<AdminComplaintStatus[]>([]);

  readonly images = signal<string[]>([]);
  readonly imagesLoading = signal(true);
  /** Image shown full size. */
  readonly preview = signal<string | null>(null);

  readonly row = computed(() => {
    const c = this.complaint();
    return c ? toAdminComplaintRow(c, this._statuses()) : null;
  });

  constructor() {
    this._service.getStatuses().subscribe({
      next: (list) => this._statuses.set(list),
      error: (err) => console.error('Failed to load complaint statuses:', err),
    });

    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.notFound.set(true);
      this.imagesLoading.set(false);
      return;
    }
    if (!this.complaint()) this.load();
    this.loadImages();
  }

  load(): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this._service.getComplaintById(this.id).subscribe({
      next: (complaint) => {
        this.isLoading.set(false);
        if (complaint) this.complaint.set(complaint);
        else this.notFound.set(true);
      },
      error: (err) => {
        console.error('Failed to load complaint:', err);
        this.isLoading.set(false);
        if (err?.status === 404) this.notFound.set(true);
        else this.error.set('تعذر تحميل بيانات الشكوى');
      },
    });
  }

  private loadImages(): void {
    this.imagesLoading.set(true);
    this._service.getComplaintImages(this.id).subscribe({
      next: (urls) => {
        this.images.set(urls);
        this.imagesLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load complaint images:', err);
        this.imagesLoading.set(false);
      },
    });
  }

  /** The list page passes the row's complaint in the navigation state (only matching ids). */
  private readNavigationComplaint(): AdminComplaint | null {
    const state =
      this._router.currentNavigation()?.extras.state ?? (history.state as object | null);
    const complaint = (state as { complaint?: AdminComplaint } | null)?.complaint;
    return complaint && complaint.id === this.id ? complaint : null;
  }
}
