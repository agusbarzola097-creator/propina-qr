'use client';

import type { Restaurant, Staff } from '@propina/bff-contract';
import { DateField } from '@/shared/ui/date-field';
import { Select } from '@/shared/ui/select';
import { personOptions, restaurantChangePatch } from './lib/filter-options';
import type { TipsFilterPatch, TipsFilters } from './lib/tips-filters';
import { ESTADO_LABEL, ESTADOS, type Estado } from './lib/tip-status';

const RANGE_ERROR = 'Tiene que ser igual o posterior a Desde.';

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
        label="Local"
        value={values.restaurantId ?? ''}
        onChange={(event) =>
          onChange(restaurantChangePatch(staff, values.staffId, event.target.value || undefined))
        }
      >
        <option value="">Todos los locales</option>
        {restaurants.map((restaurant) => (
          <option key={restaurant.id} value={restaurant.id}>
            {restaurant.name}
          </option>
        ))}
      </Select>
      <Select
        id={`${idPrefix}-staff`}
        label="Persona"
        value={values.staffId ?? ''}
        onChange={(event) => onChange({ staffId: event.target.value || undefined })}
      >
        <option value="">Todas las personas</option>
        {personOptions(staff, values.restaurantId).map((person) => (
          <option key={person.id} value={person.id}>
            {person.label}
          </option>
        ))}
      </Select>
      <Select
        id={`${idPrefix}-estado`}
        label="Estado"
        value={values.estado ?? ''}
        onChange={(event) =>
          onChange({ estado: (event.target.value || undefined) as Estado | undefined })
        }
      >
        <option value="">Todos</option>
        {ESTADOS.map((estado) => (
          <option key={estado} value={estado}>
            {ESTADO_LABEL[estado]}
          </option>
        ))}
      </Select>
      <DateField
        id={`${idPrefix}-from`}
        label="Desde"
        value={values.from ?? ''}
        onChange={(event) => onChange({ from: event.target.value || undefined })}
      />
      <DateField
        id={`${idPrefix}-to`}
        label="Hasta"
        min={values.from}
        value={values.to ?? ''}
        onChange={(event) => onChange({ to: event.target.value || undefined })}
        error={rangeInvalid ? RANGE_ERROR : undefined}
      />
    </>
  );
}
