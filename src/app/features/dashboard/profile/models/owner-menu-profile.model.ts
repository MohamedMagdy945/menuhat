import { OwnerProfileAddress } from './owner-profile-address.model';
import { OwnerProfileSubscription } from './owner-profile-subscription.model';

/** Response of GET /Profile/menu (MenuProfileDto). */
export interface OwnerMenuProfile {
  name: string | null;
  email: string | null;
  phoneNumber: string | null;
  profileImageUrl: string | null;
  coverImageUrl: string | null;
  subscription: OwnerProfileSubscription | null;
  addresses: OwnerProfileAddress[] | null;
}
