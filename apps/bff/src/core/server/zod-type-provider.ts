import type {
  FastifySchemaCompiler,
  FastifySerializerCompiler,
  FastifyTypeProvider,
} from 'fastify';
import { z } from 'zod';
import { ValidationError } from '../errors/app-error.js';

export interface ZodTypeProvider extends FastifyTypeProvider {
  validator: this['schema'] extends z.ZodType ? z.output<this['schema']> : unknown;
  serializer: this['schema'] extends z.ZodType ? z.input<this['schema']> : unknown;
}

export const zodValidatorCompiler: FastifySchemaCompiler<z.ZodType> =
  ({ schema, httpPart }) =>
  (data) => {
    const result = schema.safeParse(data);
    if (result.success) return { value: result.data };
    const details = result.error.issues.map((issue) => ({
      path: issue.path.join('.') || httpPart || 'request',
      message: issue.message,
    }));
    const [first] = details;
    return {
      error: new ValidationError(first ? `${first.path}: ${first.message}` : 'Invalid', details),
    };
  };

// Parsing the reply also guards against an api answer that drifted from the contract.
export const zodSerializerCompiler: FastifySerializerCompiler<z.ZodType> =
  ({ schema }) =>
  (data) =>
    JSON.stringify(schema.parse(data));
