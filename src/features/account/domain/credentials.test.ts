import { authErrorMessage, validateCredentials } from './credentials';

describe('validateCredentials', () => {
  it('accepts a valid email and password', () => {
    expect(validateCredentials({ email: ' daniel@exemplo.com ', password: '123456' })).toEqual({});
  });

  it('flags an invalid email and a short password', () => {
    expect(validateCredentials({ email: 'daniel@', password: '123' })).toEqual({
      email: 'Digite um e-mail válido.',
      password: 'A senha precisa ter pelo menos 6 caracteres.',
    });
  });
});

describe('authErrorMessage', () => {
  it('explains known errors in Portuguese', () => {
    expect(authErrorMessage('invalid_credentials')).toBe('E-mail ou senha incorretos.');
    expect(authErrorMessage('email_exists')).toMatch(/Já existe uma conta/);
  });

  it('falls back to a connection message', () => {
    expect(authErrorMessage(undefined)).toMatch(/Verifique a internet/);
  });
});
