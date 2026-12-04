import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { contraste, cores, gerarCss, NOME_APP, NOMES_APPS, TOQUE_MINIMO, tamanhos } from '../src';

describe('tema', () => {
  it('tema.css está igual aos tokens (rode "npm run tema -w packages/core" se falhar)', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/tema/tema.css'), 'utf8');
    expect(css).toBe(gerarCss());
  });

  for (const modo of ['claro', 'escuro'] as const) {
    it(`contraste suficiente no modo ${modo} (WCAG AA: 4,5)`, () => {
      const c = cores[modo];
      const pares: [string, string, string][] = [
        ['texto / fundo', c.texto, c.fundo],
        ['texto / superfície', c.texto, c.superficie],
        ['texto / superfície alta', c.texto, c.superficieAlta],
        ['texto suave / superfície', c.textoSuave, c.superficie],
        ['texto suave / fundo', c.textoSuave, c.fundo],
        ['botão principal', c.sobrePrimaria, c.primaria],
        ['link / superfície', c.primaria, c.superficie],
        ['erro / superfície', c.perigo, c.superficie],
        ['sucesso / superfície', c.sucesso, c.superficie],
        ['aviso / superfície', c.aviso, c.superficie],
      ];
      const fracos = pares
        .map(([nome, a, b]) => [nome, contraste(a, b)] as const)
        .filter(([, r]) => r < 4.5)
        .map(([nome, r]) => `${nome}: ${r.toFixed(2)}`);
      expect(fracos).toEqual([]);
    });
  }

  it('acessibilidade: toque de 44 px e campo de 16 px', () => {
    expect(TOQUE_MINIMO).toBeGreaterThanOrEqual(44);
    expect(tamanhos.campo).toBeGreaterThanOrEqual(16);
  });

  it('nome da marca num lugar só', () => {
    expect(NOME_APP).toBe('Ápice');
    expect(NOMES_APPS.aluno).toBe('Ápice Aluno');
  });
});
