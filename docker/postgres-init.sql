-- Local only: a role and a database per service, as Railway gives them separate Postgres plugins (ADR 0004).
-- The passwords are throwaway values that match the DATABASE_URL in docker-compose.yml.
CREATE ROLE propina LOGIN PASSWORD 'propina';
CREATE DATABASE propina OWNER propina;

CREATE ROLE mockpay LOGIN PASSWORD 'mockpay';
CREATE DATABASE mockpay OWNER mockpay;
