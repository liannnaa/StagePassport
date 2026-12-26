import { getErrorCode } from '../../features/auth/utils/authErrors';

describe('getErrorCode', () => {
  it('reads a Firebase error code', () => {
    expect(getErrorCode({ code: 'auth/invalid-credential' })).toBe(
      'auth/invalid-credential'
    );
  });

  it('returns null for errors without a string code', () => {
    expect(getErrorCode(new Error('boom'))).toBeNull();
    expect(getErrorCode({ code: 42 })).toBeNull();
    expect(getErrorCode(null)).toBeNull();
  });
});
