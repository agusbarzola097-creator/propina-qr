import { Button } from '@/shared/ui/button';
import { formatDateTime } from '@/shared/format/dates';
import { PageHeader } from '@/shared/ui/page-header';
import { ListGroup, ListRow } from '@/shared/ui/list-row';
import { RestaurantsIcon } from '@/shared/ui/icons';
import { StateMessage } from '@/shared/ui/state-message';
import { Table, TableHead, Td, Th, TableRow } from '@/shared/ui/table';
import { editRestaurantHref, newRestaurantHref } from './lib/routes';
import { listRestaurants } from './lib/restaurants.server';

export async function RestaurantsPage() {
  const restaurants = await listRestaurants();

  return (
    <>
      <PageHeader
        title="Locales"
        action={
          <Button href={newRestaurantHref}>
            <span className="md:hidden">Agregar</span>
            <span className="hidden md:inline">Agregar local</span>
          </Button>
        }
      />
      {restaurants.length === 0 ? (
        <StateMessage
          icon={<RestaurantsIcon className="size-8" />}
          title="Todavía no hay locales"
          action={<Button href={newRestaurantHref}>Agregar local</Button>}
        >
          Empezá por el primero; después vas a poder sumar a su personal.
        </StateMessage>
      ) : (
        <>
          <div className="lg:hidden">
            <ListGroup>
              {restaurants.map((restaurant) => (
                <ListRow
                  key={restaurant.id}
                  trailing={
                    <Button variant="ghost" size="sm" href={editRestaurantHref(restaurant.id)}>
                      Editar
                    </Button>
                  }
                >
                  <p className="truncate font-semibold">{restaurant.name}</p>
                  <p className="truncate text-sm text-ink-muted">{restaurant.address}</p>
                </ListRow>
              ))}
            </ListGroup>
          </div>
          <div className="hidden lg:block">
            <Table>
              <TableHead>
                <Th>Nombre</Th>
                <Th>Dirección</Th>
                <Th>Creado</Th>
                <Th />
              </TableHead>
              <tbody>
                {restaurants.map((restaurant) => (
                  <TableRow key={restaurant.id}>
                    <Td>
                      <span className="font-semibold">{restaurant.name}</span>
                    </Td>
                    <Td>{restaurant.address}</Td>
                    <Td>{formatDateTime(restaurant.createdAt)}</Td>
                    <Td align="right">
                      <Button variant="ghost" size="sm" href={editRestaurantHref(restaurant.id)}>
                        Editar
                      </Button>
                    </Td>
                  </TableRow>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );
}
