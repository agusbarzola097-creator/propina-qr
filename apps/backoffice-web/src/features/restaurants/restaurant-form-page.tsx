import { t } from '@/i18n';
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
        <PageHeader title={t.restaurants.addTitle} />
        <RestaurantForm />
      </>
    );
  }

  const restaurant = await orNotFound(getRestaurant(restaurantId));
  if (!restaurant) {
    return (
      <StateMessage
        icon={<RestaurantsIcon className="size-8" />}
        title={t.restaurants.notFound}
        action={<Button href={restaurantsHref}>{t.common.backToList}</Button>}
      />
    );
  }
  return (
    <>
      <PageHeader title={t.restaurants.editTitle} />
      <RestaurantForm key={restaurant.id} restaurant={restaurant} />
    </>
  );
}
