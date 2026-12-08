'use client';

import type { Restaurant } from '@propina/bff-contract';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { createRestaurant, updateRestaurant } from './lib/restaurants.client';
import {
  describeSaveFailure,
  toRestaurantBody,
  validateRestaurantForm,
  type RestaurantFormErrors,
} from './lib/restaurant-form';
import { restaurantsHref } from './lib/routes';

export function useRestaurantForm(restaurant: Restaurant | undefined) {
  const router = useRouter();
  const [name, setName] = useState(restaurant?.name ?? '');
  const [address, setAddress] = useState(restaurant?.address ?? '');
  const [fieldErrors, setFieldErrors] = useState<RestaurantFormErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = { name, address };
    const errors = validateRestaurantForm(values);
    setFieldErrors(errors);
    setFormError(undefined);
    if (errors.name || errors.address) return;

    setPending(true);
    try {
      const body = toRestaurantBody(values);
      if (restaurant) await updateRestaurant(restaurant.id, body);
      else await createRestaurant(body);
      router.push(restaurantsHref);
      router.refresh();
    } catch (error) {
      const failure = describeSaveFailure(error);
      setFieldErrors(failure.fieldErrors);
      setFormError(failure.formError);
      setPending(false);
    }
  }

  return { name, address, setName, setAddress, fieldErrors, formError, pending, submit };
}
