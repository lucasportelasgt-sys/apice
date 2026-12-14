import { deflateSync } from 'node:zlib';
import { expect, type Page } from '@playwright/test';

/** Nada pode passar da largura da tela, e os botões precisam ter pelo menos 44 px. */
export async function conferirCelular(page: Page) {
  const larguras = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(larguras[0], 'rolagem para o lado').toBeLessThanOrEqual(larguras[1]);
  const pequenos = await page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input, select')]
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .map((el) => ({ el: el.outerHTML.slice(0, 60), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 44),
  );
  expect(pequenos, 'alvos de toque menores que 44 px').toEqual([]);
}

/** Junta os erros de JavaScript da página, para conferir no fim do teste. */
export function vigiarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  return erros;
}

/** PNG de teste (um quadrado cinza de 16×16), gerado aqui mesmo: nada de foto real. */
export function pngDeTeste(lado = 16): Buffer {
  const crcTabela = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTabela[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const bloco = (tipo: string, dados: Buffer) => {
    const t = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
    const tam = Buffer.alloc(4);
    tam.writeUInt32BE(dados.length);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(t));
    return Buffer.concat([tam, t, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(lado, 0);
  ihdr.writeUInt32BE(lado, 4);
  ihdr[8] = 8; // 8 bits
  ihdr[9] = 0; // tons de cinza
  const linhas = Buffer.alloc((lado + 1) * lado, 0x80);
  for (let y = 0; y < lado; y++) linhas[y * (lado + 1)] = 0; // filtro "nenhum"
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(linhas)),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}
