// Criptografia do texto do aviso: o exemplo oficial do padrão (RFC 8291, apêndice A).
import { expect, it } from 'vitest';
import { cifrar, deB64url, paraB64url } from '../funcoes-fonte/cifra';

it('dá exatamente o resultado do exemplo do RFC 8291', async () => {
  const publica = deB64url(
    'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  );
  const privada = await crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
      x: paraB64url(publica.slice(1, 33)),
      y: paraB64url(publica.slice(33, 65)),
    },
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveBits'],
  );
  const corpo = await cifrar(
    'When I grow up, I want to be a watermelon',
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    'BTBZMqHH6r4Tts7J_aSIgg',
    { privada, publica },
    deB64url('DGv6ra1nlYgDCS1FRnbzlw'),
  );
  expect(paraB64url(corpo)).toBe(
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
  );
});

it('cada aviso sai diferente (chave e sal novos)', async () => {
  const p256dh =
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
  const a = await cifrar('oi', p256dh, 'BTBZMqHH6r4Tts7J_aSIgg');
  const b = await cifrar('oi', p256dh, 'BTBZMqHH6r4Tts7J_aSIgg');
  expect(paraB64url(a)).not.toBe(paraB64url(b));
  expect(a.length).toBe(21 + 65 + 2 + 1 + 16);
});
