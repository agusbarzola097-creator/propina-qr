import { sql, type AnyColumn, type SQL } from 'drizzle-orm';

const TIME_ZONE = sql.raw("'America/Argentina/Buenos_Aires'");

// Day boundaries are computed by Postgres in the Buenos Aires zone, so no local-time Date
// (or its UTC conversion) takes part in deciding which day an instant belongs to.
const startOfDay = (day: string): SQL => sql`(${day}::date)::timestamp AT TIME ZONE ${TIME_ZONE}`;
const startOfNextDay = (day: string): SQL =>
  sql`((${day}::date + 1))::timestamp AT TIME ZONE ${TIME_ZONE}`;

export function fromDayCondition(column: AnyColumn, day: string): SQL {
  return sql`${column} >= ${startOfDay(day)}`;
}

export function toDayCondition(column: AnyColumn, day: string): SQL {
  return sql`${column} < ${startOfNextDay(day)}`;
}
