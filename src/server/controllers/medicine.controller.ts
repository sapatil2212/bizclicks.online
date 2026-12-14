/**
 * Medicines list (the clinic's own formulary).
 *   GET    /api/healthcare/medicines/library        full list, filters, stats, condition tags
 *   POST   /api/healthcare/medicines                add (consultation.controller.addMedicine)
 *   PATCH  /api/healthcare/medicines/[id]           edit, link conditions, (de)activate
 *   DELETE /api/healthcare/medicines/[id]           delete one
 *   POST   /api/healthcare/medicines/bulk-delete    delete many
 * Tenant-scoped; writes need a clinical role (doctor or admin).
 */

import { z } from 'zod';

import { createHandler, type AuthContext } from '../kernel';
import { deleteMedicines, listMedicines, medicineListSchema, medicineUpdateSchema, updateMedicine } from '../services/medicine-list.service';

const idParams = z.object({ id: z.string().uuid() });
const loose = z.any();

export const medicineController = {
  library: createHandler({ operation: 'medicines.list', auth: 'tenant', query: medicineListSchema, response: loose, handle: ({ db, query }) => listMedicines(db, query) }),
  update: createHandler({
    operation: 'medicines.update',
    auth: 'tenant',
    params: idParams,
    body: medicineUpdateSchema,
    response: loose,
    message: 'Medicine saved.',
    handle: ({ ctx, db, params, body }) => updateMedicine(db, ctx as AuthContext, params.id, body),
  }),
  remove: createHandler({
    operation: 'medicines.delete',
    auth: 'tenant',
    params: idParams,
    response: loose,
    message: 'Medicine deleted.',
    handle: ({ ctx, db, params }) => deleteMedicines(db, ctx as AuthContext, [params.id]),
  }),
  bulkDelete: createHandler({
    operation: 'medicines.bulkDelete',
    auth: 'tenant',
    body: z.object({ ids: z.array(z.string().uuid()).min(1).max(500) }),
    response: loose,
    handle: ({ ctx, db, body }) => deleteMedicines(db, ctx as AuthContext, body.ids),
  }),
};
