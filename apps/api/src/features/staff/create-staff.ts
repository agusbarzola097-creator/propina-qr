import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { staffRoutes } from './api/routes.js';
import { PgRestaurantLookup } from './data/repositories/pg-restaurant-lookup.repository.js';
import { PgStaffRepository } from './data/repositories/pg-staff.repository.js';
import { CreateStaffUseCase } from './domain/use-cases/create-staff.use-case.js';
import { GetStaffByCodeUseCase } from './domain/use-cases/get-staff-by-code.use-case.js';
import { GetStaffUseCase } from './domain/use-cases/get-staff.use-case.js';
import { ListStaffUseCase } from './domain/use-cases/list-staff.use-case.js';
import { UpdateStaffUseCase } from './domain/use-cases/update-staff.use-case.js';

export function createStaff({ db }: { db: Database }): FastifyPluginAsync {
  const staff = new PgStaffRepository(db);
  const restaurants = new PgRestaurantLookup(db);
  return staffRoutes({
    list: new ListStaffUseCase(staff),
    get: new GetStaffUseCase(staff),
    getByCode: new GetStaffByCodeUseCase(staff),
    create: new CreateStaffUseCase(staff, restaurants),
    update: new UpdateStaffUseCase(staff, restaurants),
  });
}
