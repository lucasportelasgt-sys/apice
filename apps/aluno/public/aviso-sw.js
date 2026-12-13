/* global self */
// Avisos no celular: entra no service worker do app (vite.config.ts, importScripts).
// O mesmo arquivo está em apps/instrutor/public e apps/aluno/public (um teste confere).
// O texto vem cifrado da função "avisos" ({ titulo, texto }); nunca traz dado de saúde.
self.addEventListener('push', (e) => {
  let msg;
  try {
    msg = e.data ? e.data.json() : null;
  } catch {
    msg = null;
  }
  const titulo = (msg && typeof msg.titulo === 'string' && msg.titulo) || 'Ápice: novidade';
  const texto = (msg && typeof msg.texto === 'string' && msg.texto) || 'Toque para abrir o app.';
  e.waitUntil(
    self.registration.showNotification(titulo.slice(0, 80), {
      body: texto.slice(0, 200),
      icon: 'icones/icone-192.png',
      tag: 'apice-' + titulo,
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
        // Muda o endereço para o app carregar os dados de novo na tela inicial.
        return minha.navigate(self.registration.scope + '?aviso=' + Date.now() + '#/');
      }
      return self.clients.openWindow(self.registration.scope + '#/');
    })(),
  );
});
