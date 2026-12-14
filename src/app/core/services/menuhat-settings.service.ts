import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import { MenuhatSettings } from '../models/menuhat-settings.model';
import { MenuhatSocialLink } from '../models/menuhat-social-link.model';

/** Only real http(s) URLs (the backend may hold placeholders such as "htttp" or "10"). */
function validUrl(value: string | null | undefined): string | null {
  const url = value?.trim();
  if (!url) return null;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

/**
 * Menuhat's public settings (social links, store links, support numbers, about text).
 * Loaded once per app session and shared by the profile page and the footer.
 */
@Injectable({ providedIn: 'root' })
export class MenuhatSettingsService {
  private readonly http = inject(HttpClient);
  private requested = false;

  readonly settings = signal<MenuhatSettings | null>(null);

  readonly supportPhones = computed(() => {
    const s = this.settings();
    if (!s) return [];
    return [s.technicalSupportNumber1, s.technicalSupportNumber2, s.technicalSupportNumber3]
      .map((n) => n?.trim() ?? '')
      .filter((n) => !!n);
  });

  readonly socialLinks = computed<MenuhatSocialLink[]>(() => {
    const s = this.settings();
    if (!s) return [];
    const digits = s.whatsAppBotNo?.replace(/\D/g, '') ?? '';
    const links: (MenuhatSocialLink | null)[] = [
      digits
        ? {
            url: `https://wa.me/${digits}`,
            title: 'واتساب',
            icon: 'chat',
            classes: 'bg-emerald-50 text-emerald-600',
          }
        : null,
      this.link(s.facebookLink, 'فيسبوك', 'thumb_up', 'bg-blue-50 text-blue-600'),
      this.link(s.instagramLink, 'إنستغرام', 'photo_camera', 'bg-pink-50 text-pink-600'),
      this.link(s.xLink, 'منصة إكس', 'share', 'bg-sky-50 text-sky-500'),
      this.link(s.tiktokLink, 'تيك توك', 'music_note', 'bg-slate-100 text-slate-900'),
      this.link(s.websiteLink, 'الموقع الإلكتروني', 'language', 'bg-slate-100 text-slate-600'),
    ];
    return links.filter((l): l is MenuhatSocialLink => !!l);
  });

  readonly androidLink = computed(() => validUrl(this.settings()?.androidLink));
  readonly iosLink = computed(() => validUrl(this.settings()?.iosLink));
  readonly aboutUs = computed(() => this.settings()?.aboutUs?.trim() || '');

  /** Fetches the settings the first time it is called; later calls reuse them. */
  load(): void {
    if (this.requested) return;
    this.requested = true;

    this.http.get<any>(`${environment.apiUrl}/MenuhatSettings/GetCurrentSettings`).subscribe({
      next: (res) => this.settings.set((res?.data ?? res?.result ?? res) as MenuhatSettings),
      error: (err) => {
        this.requested = false; // allow a retry on the next page that needs it
        console.error('Failed to load Menuhat settings:', err);
      },
    });
  }

  private link(
    value: string | null,
    title: string,
    icon: string,
    classes: string,
  ): MenuhatSocialLink | null {
    const url = validUrl(value);
    return url ? { url, title, icon, classes } : null;
  }
}
