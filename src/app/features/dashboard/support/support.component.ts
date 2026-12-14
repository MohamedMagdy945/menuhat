import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SupportFormComponent } from './components/support-form/support-form.component';
import { SupportTrackingComponent } from './components/support-tracking/support-tracking.component';

type SupportTab = 'new' | 'tracking';

@Component({
  selector: 'app-dashboard-support',
  standalone: true,
  imports: [CommonModule, SupportFormComponent, SupportTrackingComponent],
  templateUrl: './support.component.html',
  styleUrl: './support.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportComponent {
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  /** `?tab=tracking` = الشكاوى (sidebar link); no param = new complaint (الدعم الفني). */
  readonly activeTab = signal<SupportTab>('new');

  constructor() {
    this._route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) =>
        this.activeTab.set(params.get('tab') === 'tracking' ? 'tracking' : 'new'),
      );
  }

  toggleView(): void {
    this.setTab(this.activeTab() === 'new' ? 'tracking' : 'new');
  }

  /** Keeps the tab in the URL so the sidebar highlights الدعم الفني / الشكاوى correctly. */
  setTab(tab: SupportTab): void {
    this.activeTab.set(tab);
    this._router.navigate([], {
      relativeTo: this._route,
      queryParams: { tab: tab === 'tracking' ? 'tracking' : null },
      replaceUrl: true,
    });
  }

  onComplaintSubmitted(): void {
    this.setTab('tracking');
  }
}
