import { AdminComplaint } from './admin-complaint.model';

/** Display-ready complaint row on the admin complaints page. */
export interface AdminComplaintRow {
  complaint: AdminComplaint;
  number: string;
  title: string;
  description: string;
  sender: string;
  restaurant: string | null;
  phone: string | null;
  email: string | null;
  date: Date | null;
  statusLabel: string;
  statusClass: string;
  statusDot: string;
}
