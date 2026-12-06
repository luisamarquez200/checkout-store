import { z } from 'zod';
import { createSafeStorage } from './safe-storage';

const schema = z.object({ step: z.string() });

const brokenStorage = (): Storage => {
  const fail = () => {
    throw new Error('QuotaExceededError');
  };
  return {
    length: 0,
    clear: fail,
    key: fail,
    getItem: fail,
    setItem: fail,
    removeItem: fail,
  };
};

describe('createSafeStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('writes, reads and removes validated JSON', () => {
    const storage = createSafeStorage();

    storage.write('checkout', { step: 'SUMMARY' });

    expect(storage.read('checkout', schema)).toEqual({ step: 'SUMMARY' });
    storage.remove('checkout');
    expect(storage.read('checkout', schema)).toBeNull();
  });

  it.each([
    ['malformed JSON', '{oops'],
    ['an unexpected shape', '{"step":42}'],
  ])('ignores %s', (_case, raw) => {
    window.localStorage.setItem('checkout', raw);

    expect(createSafeStorage().read('checkout', schema)).toBeNull();
  });

  it('never throws when the storage fails', () => {
    const storage = createSafeStorage(brokenStorage());

    expect(() => {
      storage.write('checkout', { step: 'PRODUCT' });
      storage.remove('checkout');
    }).not.toThrow();
    expect(storage.read('checkout', schema)).toBeNull();
  });

  it('works without any storage', () => {
    const storage = createSafeStorage(null);

    storage.write('checkout', { step: 'PRODUCT' });

    expect(storage.read('checkout', schema)).toBeNull();
  });

  it('falls back to no storage when localStorage is not accessible', () => {
    const getter = jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(createSafeStorage().read('checkout', schema)).toBeNull();
    getter.mockRestore();
  });
});
