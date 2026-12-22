import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CountUpComponent } from '../../../shared/components/count-up/count-up.component';
import { DashboardService } from '../dashboard/dashboard.service';
import { OwnerMenuProfile } from './models/owner-menu-profile.model';
import { OwnerProfileService } from './owner-profile.service';

/**
 * Restaurant owner profile page — `/dashboard/profile`.
 * Loads only GET /api/Profile/menu (MenuProfileDto):
 * name, email, phoneNumber, profileImageUrl, coverImageUrl, subscription, addresses.
 */
@Component({
  selector: 'app-owner-profile',
  imports: [RouterLink, CountUpComponent],
  templateUrl: './owner-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class OwnerProfileComponent {
  private readonly _profileService = inject(OwnerProfileService);
  private readonly _dashboardService = inject(DashboardService);

  readonly profile = signal<OwnerMenuProfile | null>(null);
  readonly isLoading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);

  readonly avatarBroken = signal(false);
  readonly coverBroken = signal(false);

  readonly displayName = computed(() => this.profile()?.name?.trim() || 'مطعمي');
  readonly initial = computed(() => this.displayName().charAt(0) || 'م');

  readonly avatarUrl = computed(() => {
    const raw = this.profile()?.profileImageUrl;
    return this.avatarBroken() || !raw ? '' : this._dashboardService.resolveImageUrl(raw);
  });

  readonly coverUrl = computed(() => {
    const raw = this.profile()?.coverImageUrl;
    return this.coverBroken() || !raw ? '' : this._dashboardService.resolveImageUrl(raw);
  });

  readonly addresses = computed(() =>
    (this.profile()?.addresses ?? []).filter((a) => !!a.address?.trim()),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.notFound.set(false);
    this.error.set(null);

    this._profileService.getMenuProfile().subscribe({
      next: (data) => {
        this.avatarBroken.set(false);
        this.coverBroken.set(false);
        this.profile.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load owner profile menu:', err);
        this.isLoading.set(false);
        if (err?.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set('تعذر تحميل بيانات الملف الشخصي');
        }
      },
    });
  }
}
