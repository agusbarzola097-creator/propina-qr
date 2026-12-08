'use client';

import type { Restaurant, Staff } from '@propina/bff-contract';
import { Alert } from '@/shared/ui/alert';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/select';
import { TextField } from '@/shared/ui/text-field';
import { AVATAR_URL_MAX, NAME_MAX } from './lib/staff-form';
import { staffHref, staffListHref } from './lib/routes';
import { useStaffForm } from './use-staff-form';

interface StaffFormProps {
  readonly restaurants: readonly Restaurant[];
  readonly staff?: Staff;
}

const AVATAR_HELP =
  'Pegá un link a una imagen que empiece con https://. Si lo dejás vacío, se ven las iniciales.';

export function StaffForm({ restaurants, staff }: StaffFormProps) {
  const form = useStaffForm(staff);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
      <div className="flex flex-col items-center gap-2 lg:w-48">
        <Avatar
          initials={form.previewInitials}
          src={form.previewUrl}
          size={96}
          onImageError={form.reportImageFailure}
        />
        <p className="max-w-full truncate font-semibold">{form.values.displayName}</p>
      </div>
      <form onSubmit={form.submit} noValidate className="flex w-full max-w-form flex-col gap-5">
        {form.formError ? <Alert tone="danger">{form.formError}</Alert> : null}
        <TextField
          id="displayName"
          label="Nombre"
          maxLength={NAME_MAX}
          autoComplete="off"
          value={form.values.displayName}
          onChange={(event) => form.setDisplayName(event.target.value)}
          error={form.fieldErrors.displayName}
        />
        <Select
          id="restaurantId"
          label="Local"
          value={form.values.restaurantId}
          onChange={(event) => form.setRestaurantId(event.target.value)}
          error={form.fieldErrors.restaurantId}
        >
          <option value="">Elegí un local</option>
          {restaurants.map((restaurant) => (
            <option key={restaurant.id} value={restaurant.id}>
              {restaurant.name}
            </option>
          ))}
        </Select>
        <div>
          <TextField
            id="avatarUrl"
            label="Foto (link, opcional)"
            type="url"
            inputMode="url"
            maxLength={AVATAR_URL_MAX}
            autoComplete="off"
            value={form.values.avatarUrl}
            onChange={(event) => form.setAvatarUrl(event.target.value)}
            help={AVATAR_HELP}
            error={form.fieldErrors.avatarUrl}
          />
          {form.imageFailed ? (
            <p role="status" className="mt-2 text-sm text-ink-subtle">
              No pudimos mostrar esa imagen.
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <Button type="submit" pending={form.pending} pendingLabel="Guardando…">
            {staff ? 'Guardar' : 'Crear persona'}
          </Button>
          <Button variant="ghost" href={staff ? staffHref(staff.id) : staffListHref}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
