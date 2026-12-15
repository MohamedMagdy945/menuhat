import { Injectable, inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { LoginUserData } from '../../features/auth/models/login-user-data.model';
import { USER_TYPES } from '../constants/user-types.constants';
import { DeliverySession } from '../models/delivery-session.model';

const DELIVERY_KEY = 'deliveryData';

@Injectable({
  providedIn: 'root',
})
export class UserDataService {
  private readonly platformId = inject(PLATFORM_ID);

  // Reactive signals for state management
  readonly currentUser = signal<LoginUserData | null>(null);
  readonly token = signal<string | null>(null);
  readonly isAuthenticated = computed(() => !!this.currentUser());
  /** Super admin (login `isAdmin: true`) — the only one who sees the admin permissions page. */
  readonly isSuperAdmin = computed(() => this.currentUser()?.isAdmin === true);
  /** Signed-in delivery company / driver (separate from the customer/owner/admin user). */
  readonly deliverySession = signal<DeliverySession | null>(null);

  constructor() {
    this.loadUserData();
  }

  /**
   * Reads user data and token from localStorage and initializes the reactive signals.
   */
  loadUserData(): LoginUserData | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    try {
      const savedToken = localStorage.getItem('usertoken');
      this.token.set(savedToken);

      const savedDelivery = localStorage.getItem(DELIVERY_KEY);
      this.deliverySession.set(
        savedDelivery ? (JSON.parse(savedDelivery) as DeliverySession) : null,
      );

      const savedUser = localStorage.getItem('userData');
      if (savedUser) {
        const parsedUser: LoginUserData = JSON.parse(savedUser);
        this.currentUser.set(parsedUser);
        return parsedUser;
      }
    } catch (error) {
      console.error('Error reading user data from localStorage:', error);
      this.currentUser.set(null);
    }

    return null;
  }

  /**
   * Saves user data and optional token into localStorage and updates signals.
   */
  setUserData(userData: LoginUserData, token?: string): void {
    this.currentUser.set(userData);
    this.deliverySession.set(null);

    if (token !== undefined) {
      this.token.set(token);
    }

    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem('userData', JSON.stringify(userData));
        localStorage.removeItem(DELIVERY_KEY);
        if (token) {
          localStorage.setItem('usertoken', token);
        }
      } catch (error) {
        console.error('Error saving user data to localStorage:', error);
      }
    }
  }

  /**
   * Starts a delivery company / driver session (DeliveryCompany/login). Replaces any
   * customer/owner/admin session; the token goes to `usertoken` so the interceptor sends it.
   */
  setDeliverySession(session: DeliverySession, token: string): void {
    this.currentUser.set(null);
    this.deliverySession.set(session);
    this.token.set(token);

    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.removeItem('userData');
        localStorage.setItem(DELIVERY_KEY, JSON.stringify(session));
        localStorage.setItem('usertoken', token);
      } catch (error) {
        console.error('Error saving delivery session to localStorage:', error);
      }
    }
  }

  /** Patches the stored delivery session (e.g. after the company edits its profile). */
  updateDeliverySession(changes: Partial<DeliverySession>): void {
    const current = this.deliverySession();
    const token = this.token();
    if (!current || !token) return;
    this.setDeliverySession({ ...current, ...changes }, token);
  }

  /**
   * Synchronously returns current user data.
   */
  getUserData(): LoginUserData | null {
    // Read-only: the session is loaded in the constructor. Reloading here wrote signals and
    // threw NG0600 when called from a `computed` (navbar / home header user name for guests).
    return this.currentUser();
  }

  /**
   * Gets user full name.
   */
  getUserFullName(): string {
    const user = this.getUserData();
    return user?.fullName || '';
  }

  /**
   * Gets user ID.
   */
  getUserId(): number | null {
    const user = this.getUserData();
    return user ? user.id : null;
  }

  /**
   * Gets authentication token.
   */
  getToken(): string | null {
    if (this.token()) {
      return this.token();
    }
    if (isPlatformBrowser(this.platformId)) {
      return localStorage.getItem('usertoken');
    }
    return null;
  }

  /**
   * Landing URL of the layout that matches the signed-in user's role:
   * admin → `/admin`, restaurant owner → `/dashboard`, delivery company / driver →
   * `/delivery-company`, otherwise `null` (customer or guest → the main site).
   */
  getRoleHomeUrl(): '/admin' | '/dashboard' | '/delivery-company' | null {
    if (!this.getToken()) {
      return null;
    }
    if (this.deliverySession()) {
      return '/delivery-company';
    }
    const user = this.getUserData();
    if (!user) {
      return null;
    }
    if (user.userTypeId === USER_TYPES.admin) {
      return '/admin';
    }
    if (user.userTypeId === USER_TYPES.owner || !!user.businessOwner) {
      return '/dashboard';
    }
    return null;
  }

  /**
   * Clears user data and token from storage and resets signals (logout).
   */
  clearUserData(): void {
    this.currentUser.set(null);
    this.token.set(null);
    this.deliverySession.set(null);

    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.removeItem('userData');
        localStorage.removeItem(DELIVERY_KEY);
        localStorage.removeItem('usertoken');
      } catch (error) {
        console.error('Error clearing user data from localStorage:', error);
      }
    }
  }

  /**
   * Signs out completely: clears the session, **all** of the app's localStorage / sessionStorage
   * (saved location, pending registration, …) and reloads the app at `redirectTo`, so no cached
   * data of the previous account (restaurant, menus, orders kept in root services) survives.
   */
  logout(redirectTo = '/login'): void {
    this.clearUserData();
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (error) {
      console.error('Error clearing storage on logout:', error);
    }
    window.location.replace(redirectTo);
  }
}
