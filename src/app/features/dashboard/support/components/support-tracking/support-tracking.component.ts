import { Component, ChangeDetectionStrategy, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { SupportService } from '../../services/support.service';
import { ComplaintItem } from '../../models/complaint-item.model';

/** Pill colours per status (by id when known, else by name). */
const STATUS_STYLES: Record<string, { pill: string; dot: string }> = {
  received: { pill: 'bg-blue-50 text-blue-600', dot: 'bg-blue-500' },
  inProgress: { pill: 'bg-amber-50 text-amber-600', dot: 'bg-amber-500' },
  solved: { pill: 'bg-emerald-50 text-emerald-600', dot: 'bg-emerald-500' },
  closed: { pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  rejected: { pill: 'bg-rose-50 text-rose-600', dot: 'bg-rose-500' },
};
const STATUS_BY_ID: Record<number, string> = {
  1: 'received',
  2: 'inProgress',
  3: 'solved',
  4: 'closed',
  5: 'rejected',
};
const STATUS_BY_NAME: Record<string, string> = {
  مستلم: 'received',
  استلام: 'received',
  'قيد المعالجة': 'inProgress',
  'تم الحل': 'solved',
  قبول: 'solved',
  مغلقة: 'closed',
  إغلاق: 'closed',
  رفض: 'rejected',
};

/** «الشكاوى» — the owner's complaints (GET /SupportComplaints) as cards; a card opens its details. */
@Component({
  selector: 'app-support-tracking',
  standalone: true,
  templateUrl: './support-tracking.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportTrackingComponent implements OnInit {
  private readonly supportService = inject(SupportService);

  readonly complaints = signal<ComplaintItem[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedComplaint = signal<ComplaintItem | null>(null);
  readonly isDetailsModalOpen = signal<boolean>(false);
  readonly isLoadingDetails = signal<boolean>(false);
  readonly detailsError = signal(false);
  /** Ignores a details answer that arrives after another card was opened. */
  private _detailsRequest?: Subscription;

  ngOnInit(): void {
    this.loadComplaints();
  }

  loadComplaints(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.supportService.getComplaints().subscribe({
      next: (list) => {
        this.complaints.set(list);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.complaints.set([]);
        this.errorMessage.set(err?.error?.message || 'تعذر تحميل الشكاوى');
        this.isLoading.set(false);
      },
    });
  }

  statusStyle(item: ComplaintItem): { pill: string; dot: string } {
    const key =
      (item.statusId ? STATUS_BY_ID[item.statusId] : undefined) ??
      STATUS_BY_NAME[String(item.status).trim()] ??
      'closed';
    return STATUS_STYLES[key];
  }

  /** Opens at once with the card's data, then fills in GET /SupportComplaints/GetSupportComplaint/{id}. */
  openDetails(item: ComplaintItem): void {
    this.selectedComplaint.set(item);
    this.isDetailsModalOpen.set(true);
    this.detailsError.set(false);
    this.isLoadingDetails.set(true);
    this._detailsRequest?.unsubscribe();
    this._detailsRequest = this.supportService.getComplaintDetails(item.id).subscribe({
      next: (details) => {
        this.isLoadingDetails.set(false);
        if (details) this.selectedComplaint.set({ ...item, ...withoutEmpty(details) });
      },
      error: () => {
        this.isLoadingDetails.set(false);
        this.detailsError.set(true);
      },
    });
  }

  closeDetails(): void {
    this._detailsRequest?.unsubscribe();
    this.isDetailsModalOpen.set(false);
    this.isLoadingDetails.set(false);
    this.selectedComplaint.set(null);
  }
}

/** Keeps the card's values where the details answer has nothing. */
function withoutEmpty(item: ComplaintItem): Partial<ComplaintItem> {
  return Object.fromEntries(
    Object.entries(item).filter(([, v]) => v !== '' && v !== null && v !== undefined),
  ) as Partial<ComplaintItem>;
}
