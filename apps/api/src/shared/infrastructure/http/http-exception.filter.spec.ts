import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { toErrorBody } from './http-exception.filter';

const UNEXPECTED = { statusCode: 500, error: 'Internal Server Error', message: 'Unexpected error' };

describe('toErrorBody', () => {
  it('keeps the message of HTTP exceptions', () => {
    expect(toErrorBody(new NotFoundException('Product p-1 not found'))).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Product p-1 not found',
    });
  });

  it('keeps validation messages as a list', () => {
    expect(toErrorBody(new BadRequestException(['email must be an email']))).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: ['email must be an email'],
    });
  });

  it.each([
    ['a string response', new HttpException('Too many requests', 429), 'Too many requests'],
    ['a response without message', new HttpException({ other: 1 }, 418), 'Http Exception'],
    ['a non text message', new HttpException({ message: 42 }, 400), 'Http Exception'],
  ])('falls back to the exception message for %s', (_case, exception, message) => {
    expect(toErrorBody(exception).message).toBe(message);
  });

  it('uses a generic error name for unknown status codes', () => {
    expect(toErrorBody(new HttpException('custom', 599))).toEqual({
      statusCode: 599,
      error: 'Error',
      message: 'custom',
    });
  });

  it.each([new Error('secret details'), 'not an error'])(
    'hides unexpected errors behind a 500 (%p)',
    (exception) => {
      expect(toErrorBody(exception)).toEqual(UNEXPECTED);
    },
  );
});
