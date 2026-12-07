import type { Staff } from '@propina/bff-contract';
import { initialsOf } from '../../../shared/staff/initials.js';
import type { ApiStaff } from './repositories/staff.repository.js';

export const buildTipUrl = (tipWebPublicUrl: string, publicCode: string): string =>
  `${tipWebPublicUrl}/t/${publicCode}`;

export const toStaff = (staff: ApiStaff, tipWebPublicUrl: string): Staff => ({
  ...staff,
  initials: initialsOf(staff.displayName),
  tipUrl: buildTipUrl(tipWebPublicUrl, staff.publicCode),
});
