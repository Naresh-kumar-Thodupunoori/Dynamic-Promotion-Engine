import { Request } from 'express';
import { getParam } from '../../../src/api/params';

function mockRequest(params: Record<string, unknown>): Request {
  return { params } as unknown as Request;
}

describe('getParam', () => {
  it('returns string route parameters', () => {
    expect(getParam(mockRequest({ userId: 'user-1' }), 'userId')).toBe('user-1');
  });

  it('throws when parameter is not a string', () => {
    expect(() => getParam(mockRequest({ userId: ['a', 'b'] }), 'userId')).toThrow(
      'Missing route parameter: userId',
    );
  });

  it('throws when parameter is undefined', () => {
    expect(() => getParam(mockRequest({}), 'orderId')).toThrow(
      'Missing route parameter: orderId',
    );
  });
});
