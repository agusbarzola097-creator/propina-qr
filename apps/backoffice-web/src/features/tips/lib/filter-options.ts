import type { Staff } from '@propina/bff-contract';
import { t } from '@/i18n';
import type { TipsFilterPatch } from './tips-filters';

export interface PersonOption {
  readonly id: string;
  readonly label: string;
}

/** With a restaurant chosen, only its staff; inactive people are marked. */
export function personOptions(staff: readonly Staff[], restaurantId?: string): PersonOption[] {
  return staff
    .filter((person) => !restaurantId || person.restaurant.id === restaurantId)
    .map((person) => ({
      id: person.id,
      label: person.active ? person.displayName : t.tips.filters.inactivePerson(person.displayName),
    }));
}

/** Choosing a restaurant clears a person who doesn't belong to it. */
export function restaurantChangePatch(
  staff: readonly Staff[],
  staffId: string | undefined,
  restaurantId: string | undefined,
): TipsFilterPatch {
  const keepsPerson =
    !staffId ||
    !restaurantId ||
    staff.some((person) => person.id === staffId && person.restaurant.id === restaurantId);
  return { restaurantId, ...(keepsPerson ? {} : { staffId: undefined }) };
}
