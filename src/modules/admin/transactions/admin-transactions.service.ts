import { Injectable } from '@nestjs/common';
import type { TransactionWithVendor } from '../../../database/documents/joined.document.js';
import { TransactionsRepository } from '../../../database/repositories/transactions.repository.js';

/** Read-only on purpose: no route creates or edits payment records. */
@Injectable()
export class AdminTransactionsService {
  constructor(private readonly transactions: TransactionsRepository) {}

  list(): Promise<TransactionWithVendor[]> {
    return this.transactions.findForAdmin();
  }
}
