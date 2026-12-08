'use client';

import type { Restaurant } from '@propina/bff-contract';
import { useRouter } from 'next/navigation';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Select } from '@/shared/ui/select';
import { staffFiltersHref, type StaffFilters, type StatusFilter } from './lib/staff-filters';

const STATUS_OPTIONS = [
  { value: 'activos', label: 'Activos' },
  { value: 'inactivos', label: 'Inactivos' },
  { value: 'todos', label: 'Todos' },
] as const;

interface StaffListFiltersProps {
  readonly filters: StaffFilters;
  readonly restaurants: readonly Restaurant[];
}

export function StaffListFilters({ filters, restaurants }: StaffListFiltersProps) {
  const router = useRouter();
  const go = (next: StaffFilters) => router.push(staffFiltersHref(next));

  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end">
      <div className="md:w-72">
        <Select
          id="staff-restaurant"
          label="Local"
          value={filters.restaurantId ?? ''}
          onChange={(event) => go({ ...filters, restaurantId: event.target.value || undefined })}
        >
          <option value="">Todos los locales</option>
          {restaurants.map((restaurant) => (
            <option key={restaurant.id} value={restaurant.id}>
              {restaurant.name}
            </option>
          ))}
        </Select>
      </div>
      <SegmentedControl<StatusFilter>
        label="Estado"
        options={STATUS_OPTIONS}
        value={filters.status}
        onChange={(status) => go({ ...filters, status })}
      />
    </div>
  );
}
