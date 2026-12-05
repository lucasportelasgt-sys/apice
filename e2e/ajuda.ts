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
