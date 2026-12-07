import type { DeliveryActivity, DeliveryLog } from '../repositories/delivery-log.repository.js';

export interface ListRecentDeliveriesInput {
  readonly limit: number;
}

export interface ListRecentDeliveriesOutput {
  readonly deliveries: readonly DeliveryActivity[];
}

export class ListRecentDeliveriesUseCase {
  constructor(private readonly log: DeliveryLog) {}

  async execute(input: ListRecentDeliveriesInput): Promise<ListRecentDeliveriesOutput> {
    return { deliveries: await this.log.listRecent(input.limit) };
  }
}
