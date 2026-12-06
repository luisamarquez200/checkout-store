import type { Product, ProductsApi } from '@/features/products';
import type { HttpError, HttpResult } from '@/shared/lib/http-client';
import { ok, type Result } from '@/shared/lib/result';

export class FakeProductsApi implements ProductsApi {
  private answer: Result<Product[], HttpError>;

  constructor(products: Product[] = []) {
    this.answer = ok(products);
  }

  answerWith(answer: Result<Product[], HttpError>): this {
    this.answer = answer;
    return this;
  }

  list(): HttpResult<Product[]> {
    return Promise.resolve(this.answer);
  }
}
