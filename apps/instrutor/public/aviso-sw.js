/* global self */
// Avisos no celular: entra no service worker do app (vite.config.ts, importScripts).
// O aviso chega vazio, sem nenhum dado de aluno; o texto é sempre este.
self.addEventListener('push', (e) => {
  e.waitUntil(
    self.registration.showNotification('Ápice: novidade de aluno', {
      body: 'Um aluno terminou a anamnese e espera você. Toque para ver.',
      icon: 'icones/icone-192.png',
      tag: 'apice-aluno',
      renotify: true,
      lang: 'pt-BR',
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const minha = abertas.find((c) => c.url.startsWith(self.registration.scope));
      if (minha) {
        await minha.focus();
        // Muda o endereço para o app carregar os dados de novo na aba Hoje.
        return minha.navigate(self.registration.scope + '?aviso=' + Date.now() + '#/');
      }
      return self.clients.openWindow(self.registration.scope + '#/');
    })(),
  );
});
