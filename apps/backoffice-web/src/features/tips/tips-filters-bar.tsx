'use client';

import type { Restaurant, Staff } from '@propina/bff-contract';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Sheet } from '@/shared/ui/sheet';
import { FilterFields } from './filter-fields';
import {
  clearFilters,
  countActiveFilters,
  hasInvalidDateRange,
  tipsFiltersHref,
  withFilterChange,
  type TipsFilterPatch,
  type TipsFilters,
} from './lib/tips-filters';

interface TipsFiltersBarProps {
  readonly filters: TipsFilters;
  readonly restaurants: readonly Restaurant[];
  readonly staff: readonly Staff[];
}

/** Inline fields that apply on change from `lg`; a "Filtros" button and a sheet below it. */
export function TipsFiltersBar({ filters, restaurants, staff }: TipsFiltersBarProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const active = countActiveFilters(filters);

  const apply = (next: TipsFilters) => router.push(tipsFiltersHref(next));

  function openSheet() {
    setDraft(filters);
    setOpen(true);
  }

  function showResults() {
    apply(withFilterChange(draft, {}));
    setOpen(false);
  }

  function clearAll() {
    apply(clearFilters());
    setOpen(false);
  }

  const common = { restaurants, staff };

  return (
    <div className="mb-6">
      <div className="lg:hidden">
        <Button variant="secondary" onClick={openSheet} aria-haspopup="dialog">
          {active > 0 ? `Filtros · ${active}` : 'Filtros'}
        </Button>
        <Sheet open={open} onClose={() => setOpen(false)} title="Filtros">
          <div className="flex flex-col gap-4">
            <FilterFields
              {...common}
              idPrefix="sheet"
              values={draft}
              rangeInvalid={hasInvalidDateRange(draft)}
              onChange={(patch: TipsFilterPatch) =>
                setDraft((current) => withFilterChange(current, patch))
              }
            />
            <Button fullWidth onClick={showResults} disabled={hasInvalidDateRange(draft)}>
              Ver resultados
            </Button>
            <Button variant="ghost" fullWidth onClick={clearAll}>
              Limpiar
            </Button>
          </div>
        </Sheet>
      </div>

      <div className="hidden lg:block">
        <div className="grid grid-cols-5 gap-4">
          <FilterFields
            {...common}
            idPrefix="inline"
            values={filters}
            rangeInvalid={hasInvalidDateRange(filters)}
            onChange={(patch) => apply(withFilterChange(filters, patch))}
          />
        </div>
        {active > 0 ? (
          <div className="mt-3">
            <Button variant="ghost" size="sm" onClick={clearAll}>
              Limpiar filtros
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
