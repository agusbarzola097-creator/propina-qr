'use client';

import type { Restaurant, Staff } from '@propina/bff-contract';
import { t } from '@/i18n';
import { Alert } from '@/shared/ui/alert';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/select';
import { TextField } from '@/shared/ui/text-field';
import { useStaffForm } from '../hooks/use-staff-form';
import { staffHref, staffListHref } from '../lib/routes';
import { AVATAR_URL_MAX, NAME_MAX } from '../lib/staff-form';

interface StaffFormProps {
  readonly restaurants: readonly Restaurant[];
  readonly staff?: Staff;
}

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
          label={t.staff.form.name}
          maxLength={NAME_MAX}
          autoComplete="off"
          value={form.values.displayName}
          onChange={(event) => form.setDisplayName(event.target.value)}
          error={form.fieldErrors.displayName}
        />
        <Select
          id="restaurantId"
          label={t.staff.form.restaurant}
          value={form.values.restaurantId}
          onChange={(event) => form.setRestaurantId(event.target.value)}
          error={form.fieldErrors.restaurantId}
        >
          <option value="">{t.staff.form.pickRestaurant}</option>
          {restaurants.map((restaurant) => (
            <option key={restaurant.id} value={restaurant.id}>
              {restaurant.name}
            </option>
          ))}
        </Select>
        <div>
          <TextField
            id="avatarUrl"
            label={t.staff.form.photo}
            type="url"
            inputMode="url"
            maxLength={AVATAR_URL_MAX}
            autoComplete="off"
            value={form.values.avatarUrl}
            onChange={(event) => form.setAvatarUrl(event.target.value)}
            help={t.staff.form.photoHelp}
            onBlur={form.settleNow}
            error={form.fieldErrors.avatarUrl}
          />
          {form.imageFailed ? (
            <p role="status" className="mt-2 text-sm text-ink-subtle">
              {t.staff.form.photoFailed}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <Button type="submit" pending={form.pending} pendingLabel={t.common.saving}>
            {staff ? t.common.save : t.staff.create}
          </Button>
          <Button variant="ghost" href={staff ? staffHref(staff.id) : staffListHref}>
            {t.common.cancel}
          </Button>
        </div>
      </form>
    </div>
  );
}
