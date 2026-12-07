import { initialsOf } from '../../../shared/staff/initials.js';

/** A person who receives tips, as the api describes them. */
export interface Staff {
  readonly id: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly active: boolean;
  readonly publicCode: string;
  readonly restaurant: { readonly id: string; readonly name: string };
  readonly createdAt: string;
}

/** What the bff adds on top of the api's answer. */
export interface StaffProfile extends Staff {
  readonly initials: string;
  readonly tipUrl: string;
}

export const buildTipUrl = (tipWebPublicUrl: string, publicCode: string): string =>
  `${tipWebPublicUrl}/t/${publicCode}`;

export const toStaffProfile = (staff: Staff, tipWebPublicUrl: string): StaffProfile => ({
  ...staff,
  initials: initialsOf(staff.displayName),
  tipUrl: buildTipUrl(tipWebPublicUrl, staff.publicCode),
});
