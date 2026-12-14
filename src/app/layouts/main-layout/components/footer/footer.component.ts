import { Component, ChangeDetectionStrategy, computed, inject, OnInit } from '@angular/core';
import { MenuhatSettingsService } from '../../../../core/services/menuhat-settings.service';

/** Used until /MenuhatSettings returns real store URLs. */
const DEFAULT_ANDROID_LINK = 'https://play.google.com/store/apps/details?id=com.zits.menuhat';
const DEFAULT_IOS_LINK = 'https://apps.apple.com/eg/app/smart-cashier/id6757008381';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  selector: 'app-footer',
  styleUrl: './footer.component.css',
  templateUrl: './footer.component.html',
})
export class Footer implements OnInit {
  private readonly settings = inject(MenuhatSettingsService);

  readonly year = new Date().getFullYear();
  readonly androidLink = computed(() => this.settings.androidLink() ?? DEFAULT_ANDROID_LINK);
  readonly iosLink = computed(() => this.settings.iosLink() ?? DEFAULT_IOS_LINK);

  ngOnInit(): void {
    this.settings.load();
  }
}
