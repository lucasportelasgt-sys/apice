/**
 * Mantém o app instalado no celular sempre na versão publicada.
 *
 * O app guarda uma cópia para funcionar sem internet. Sem isto, a cópia nova só entrava quando o
 * app era fechado de verdade, o que no celular quase nunca acontece. Aqui o app procura versão nova
 * ao voltar para a tela e a cada hora; quando acha, a página recarrega sozinha (registerType 'autoUpdate').
 */
type RegistrarSW = (op: {
  immediate?: boolean;
  onRegisteredSW?: (url: string, reg: ServiceWorkerRegistration | undefined) => void;
}) => unknown;

export function manterAtualizado(registrar: RegistrarSW): void {
  registrar({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const procurar = () => {
        if (navigator.onLine) reg.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') procurar();
      });
      setInterval(procurar, 60 * 60 * 1000);
    },
  });
}
