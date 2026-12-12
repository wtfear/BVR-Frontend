import Dexie, { type Table } from 'dexie';
import type { CompleteOfflineHandoverInput } from '../../api/types';

export interface OfflineHandoverRecord extends CompleteOfflineHandoverInput {
  assignment_id: string;
  queued_at: string;
  sync_status: 'PENDING' | 'FAILED_REVOKED' | 'FAILED_OTP_LOCKED';
  last_error?: string;
}

class BvrDeliveryDatabase extends Dexie {
  offlineHandovers!: Table<OfflineHandoverRecord, string>;

  constructor() {
    super('bvr_delivery_pwa');
    this.version(1).stores({
      offlineHandovers: 'assignment_id, sync_status, queued_at',
    });
  }
}

let dbInstance: BvrDeliveryDatabase | null = null;

/** Lazily opened inside the Delivery Boy portal chunk only (never in Customer bundle). */
export function getDeliveryDb(): BvrDeliveryDatabase {
  if (!dbInstance) {
    dbInstance = new BvrDeliveryDatabase();
  }
  return dbInstance;
}
