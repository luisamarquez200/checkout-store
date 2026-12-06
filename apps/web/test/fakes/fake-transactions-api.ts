import type { CheckoutOrder } from '@/features/checkout';
import type { Transaction, TransactionsApi } from '@/features/transaction';
import type { HttpError, HttpResult } from '@/shared/lib/http-client';
import { ok, type Result } from '@/shared/lib/result';
import { aTransaction } from '@test/builders/transaction.builder';

type Answer = Result<Transaction, HttpError>;

/** `get` answers in order and then repeats the last answer, to script a polling sequence. */
export class FakeTransactionsApi implements TransactionsApi {
  readonly orders: CheckoutOrder[] = [];
  readonly polledIds: string[] = [];
  private createAnswer: Answer = ok(aTransaction().build());
  private getAnswers: Answer[] = [ok(aTransaction().build())];

  answerCreateWith(answer: Answer): this {
    this.createAnswer = answer;
    return this;
  }

  answerGetWith(...answers: Answer[]): this {
    this.getAnswers = answers;
    return this;
  }

  create(order: CheckoutOrder): HttpResult<Transaction> {
    this.orders.push(order);
    return Promise.resolve(this.createAnswer);
  }

  get(id: string): HttpResult<Transaction> {
    this.polledIds.push(id);
    const answer = this.getAnswers.length > 1 ? this.getAnswers.shift() : this.getAnswers[0];
    return Promise.resolve(answer ?? ok(aTransaction().build()));
  }
}
