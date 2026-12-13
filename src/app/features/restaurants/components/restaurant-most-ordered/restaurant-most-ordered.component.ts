import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ResuaurantProfileService } from '../../services/resuaurant-profile.service';
import { RestaurantMenuProduct } from '../../models/restaurant-menu-product.model';
import { RestaurantMenuItemCardComponent } from '../restaurant-menu-item-card/restaurant-menu-item-card.component';

/** الأكثر طلباً tab — loads the restaurant's most popular products by its serial. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-restaurant-most-ordered',
  standalone: true,
  imports: [RestaurantMenuItemCardComponent],
  templateUrl: './restaurant-most-ordered.component.html',
})
export class RestaurantMostOrderedComponent {
  readonly serial = input.required<string>();

  readonly products = signal<RestaurantMenuProduct[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  private readonly _profileService = inject(ResuaurantProfileService);
  private _request?: Subscription;

  constructor() {
    // Load on first render and whenever the restaurant changes.
    effect(() => {
      const serial = this.serial();
      untracked(() => this.load(serial));
    });
    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());
  }

  reload(): void {
    this.load(this.serial());
  }

  private load(serial: string): void {
    this._request?.unsubscribe();
    if (!serial) {
      this.products.set([]);
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this._request = this._profileService.GetMostPopularProducts(serial).subscribe({
      next: (products) => {
        this.products.set(products);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        console.error('Failed to load most popular products:', error);
        this.errorMessage.set('تعذر تحميل الأكثر طلباً. يرجى المحاولة مرة أخرى.');
        this.isLoading.set(false);
      },
    });
  }
}
