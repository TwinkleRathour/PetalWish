import { z } from 'zod';
import { PAYMENT_STATUSES } from '../models/index.js';
import { pagination, objectId } from './common.js';

export const listPaymentsQuery = z.object({
  status: z.enum(PAYMENT_STATUSES).optional(),
  ...pagination
});

export const adminListPaymentsQuery = listPaymentsQuery
  .extend({
    userId: objectId.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
  .refine((v) => !(v.from && v.to && v.from > v.to), {
    message: '`from` date must not be after `to` date',
    path: ['from']
  });
