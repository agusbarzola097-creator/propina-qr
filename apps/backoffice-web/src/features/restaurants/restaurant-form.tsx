'use client';

import type { Restaurant } from '@propina/bff-contract';
import { Alert } from '@/shared/ui/alert';
import { t } from '@/i18n';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { ADDRESS_MAX, NAME_MAX } from './lib/restaurant-form';
import { restaurantsHref } from './lib/routes';
import { useRestaurantForm } from './use-restaurant-form';

export function RestaurantForm({ restaurant }: { restaurant?: Restaurant }) {
  const form = useRestaurantForm(restaurant);

  return (
    <form onSubmit={form.submit} noValidate className="flex max-w-form flex-col gap-5">
      {form.formError ? <Alert tone="danger">{form.formError}</Alert> : null}
      <TextField
        id="name"
        label={t.restaurants.name}
        maxLength={NAME_MAX}
        autoComplete="off"
        value={form.name}
        onChange={(event) => form.setName(event.target.value)}
        error={form.fieldErrors.name}
      />
      <TextField
        id="address"
        label={t.restaurants.address}
        maxLength={ADDRESS_MAX}
        autoComplete="off"
        value={form.address}
        onChange={(event) => form.setAddress(event.target.value)}
        error={form.fieldErrors.address}
      />
      <div className="flex flex-col gap-3 md:flex-row">
        <Button type="submit" pending={form.pending} pendingLabel={t.common.saving}>
          {restaurant ? t.common.save : t.restaurants.create}
        </Button>
        <Button variant="ghost" href={restaurantsHref}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
