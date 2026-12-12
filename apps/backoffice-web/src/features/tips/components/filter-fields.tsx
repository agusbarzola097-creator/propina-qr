'use client';

import type { Restaurant, Staff } from '@propina/bff-contract';
import { t } from '@/i18n';
import { Select } from '@/shared/ui/select';
import { personOptions, restaurantChangePatch } from '../lib/filter-options';
import type { TipsFilterPatch, TipsFilters } from '../lib/tips-filters';
import { estadoLabel, ESTADOS, type Estado } from '../lib/tip-status';
import { FilterDateField } from './filter-date-field';
interface FilterFieldsProps {
  readonly idPrefix: string;
  readonly values: TipsFilters;
  readonly restaurants: readonly Restaurant[];
  readonly staff: readonly Staff[];
  readonly rangeInvalid: boolean;
  readonly onChange: (patch: TipsFilterPatch) => void;
}

export function FilterFields({
  idPrefix,
  values,
  restaurants,
  staff,
  rangeInvalid,
  onChange,
}: FilterFieldsProps) {
  return (
    <>
      <Select
        id={`${idPrefix}-restaurant`}
        label={t.tips.filters.restaurant}
        value={values.restaurantId ?? ''}
        onChange={(event) =>
          onChange(restaurantChangePatch(staff, values.staffId, event.target.value || undefined))
        }
      >
        <option value="">{t.tips.filters.allRestaurants}</option>
        {restaurants.map((restaurant) => (
          <option key={restaurant.id} value={restaurant.id}>
            {restaurant.name}
          </option>
        ))}
      </Select>
      <Select
        id={`${idPrefix}-staff`}
        label={t.tips.filters.person}
        value={values.staffId ?? ''}
        onChange={(event) => onChange({ staffId: event.target.value || undefined })}
      >
        <option value="">{t.tips.filters.allPeople}</option>
        {personOptions(staff, values.restaurantId).map((person) => (
          <option key={person.id} value={person.id}>
            {person.label}
          </option>
        ))}
      </Select>
      <Select
        id={`${idPrefix}-estado`}
        label={t.tips.filters.status}
        value={values.estado ?? ''}
        onChange={(event) =>
          onChange({ estado: (event.target.value || undefined) as Estado | undefined })
        }
      >
        <option value="">{t.tips.filters.allStatuses}</option>
        {ESTADOS.map((estado) => (
          <option key={estado} value={estado}>
            {estadoLabel(estado)}
          </option>
        ))}
      </Select>
      <FilterDateField
        id={`${idPrefix}-from`}
        label={t.tips.filters.from}
        value={values.from}
        onCommit={(from) => onChange({ from })}
      />
      <FilterDateField
        id={`${idPrefix}-to`}
        label={t.tips.filters.to}
        min={values.from}
        value={values.to}
        onCommit={(to) => onChange({ to })}
        error={rangeInvalid ? t.tips.filters.rangeError : undefined}
      />
    </>
  );
}
