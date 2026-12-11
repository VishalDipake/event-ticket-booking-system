import { clearAuthToken, getAuthToken, setAuthToken } from './authToken';

describe('auth token storage', () => {
  afterEach(() => clearAuthToken());

  it('persists and clears the authentication token', () => {
    setAuthToken('verified-jwt');
    expect(getAuthToken()).toBe('verified-jwt');

    clearAuthToken();
    expect(getAuthToken()).toBeNull();
  });
});
