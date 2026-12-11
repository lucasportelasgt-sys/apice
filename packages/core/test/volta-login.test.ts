import { describe, expect, it } from 'vitest';
import { lerVoltaLogin } from '../src/volta-login';

describe('volta do login', () => {
  it('sem erro no endereço, não diz nada', () => {
    expect(lerVoltaLogin('', '')).toBeNull();
    expect(lerVoltaLogin('?convite=abcdefgh', '#/convite/abcdefgh')).toBeNull();
  });
  it('explica cada erro em português', () => {
    const m = (q: string) => lerVoltaLogin('?' + q, '#' + q);
    expect(m('error=server_error&error_description=Unable+to+exchange+external+code%3A+x')).toMatch(
      /G1/,
    );
    expect(m('error=access_denied&error_code=otp_expired')).toMatch(/link do e-mail venceu/);
    expect(m('error=access_denied')).toMatch(/G4/);
    expect(m('error=server_error&error_code=unexpected_failure')).toMatch(/unexpected_failure/);
  });
  it('lê o erro também depois do # e avisa quando sobrou o código', () => {
    expect(lerVoltaLogin('', '#error=access_denied')).toMatch(/G4/);
    expect(lerVoltaLogin('?code=abc', '')).toMatch(/G6/);
  });
  it('nunca mostra texto vindo do endereço', () => {
    const t = lerVoltaLogin('?error=Ligue%20para%20o%20golpe&error_description=golpe', '');
    expect(t).toMatch(/G5/);
    expect(t).not.toMatch(/golpe/);
  });
});
