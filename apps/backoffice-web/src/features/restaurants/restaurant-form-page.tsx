import { orNotFound } from '@/shared/bff/error';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { RestaurantsIcon } from '@/shared/ui/icons';
import { StateMessage } from '@/shared/ui/state-message';
import { getRestaurant } from './lib/restaurants.server';
import { restaurantsHref } from './lib/routes';
import { RestaurantForm } from './restaurant-form';

/** The create form, or the edit form when `restaurantId` is given. */
export async function RestaurantFormPage({ restaurantId }: { restaurantId?: string }) {
  if (!restaurantId) {
    return (
      <>
        <PageHeader title="Agregar local" />
        <RestaurantForm />
      </>
    );
  }

  const restaurant = await orNotFound(getRestaurant(restaurantId));
  if (!restaurant) {
    return (
      <StateMessage
        icon={<RestaurantsIcon className="size-8" />}
        title="No encontramos este local"
        action={<Button href={restaurantsHref}>Volver al listado</Button>}
      />
    );
  }
  return (
    <>
      <PageHeader title="Editar local" />
      <RestaurantForm key={restaurant.id} restaurant={restaurant} />
    </>
  );
}
