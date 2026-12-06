import type { ArgumentsHost } from '@nestjs/common';
import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

const setup = () => {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { host, status, json, filter: new HttpExceptionFilter() };
};

describe('HttpExceptionFilter', () => {
  it('keeps the message of HTTP exceptions', () => {
    const { host, status, json, filter } = setup();

    filter.catch(new NotFoundException('Product p-1 not found'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({
      statusCode: 404,
      error: 'Not Found',
      message: 'Product p-1 not found',
    });
  });

  it('keeps validation messages as a list', () => {
    const { host, json, filter } = setup();

    filter.catch(new BadRequestException(['email must be an email']), host);

    expect(json).toHaveBeenCalledWith({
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
    const { host, json, filter } = setup();

    filter.catch(exception, host);

    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message }));
  });

  it('uses a generic error name for unknown status codes', () => {
    const { host, json, filter } = setup();

    filter.catch(new HttpException('custom', 599), host);

    expect(json).toHaveBeenCalledWith({ statusCode: 599, error: 'Error', message: 'custom' });
  });

  it.each([new Error('secret details'), 'not an error'])(
    'hides unexpected errors behind a 500 (%p)',
    (exception) => {
      const { host, status, json, filter } = setup();

      filter.catch(exception, host);

      expect(status).toHaveBeenCalledWith(500);
      expect(json).toHaveBeenCalledWith({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Unexpected error',
      });
    },
  );
});
