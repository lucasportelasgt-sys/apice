/** Baixar ou compartilhar um arquivo gerado no aparelho (PDF, imagem, CSV). */

export function baixarArquivo(nome: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** O aparelho sabe compartilhar arquivos (celular: abre a lista com o WhatsApp)? */
export function podeCompartilhar(nome: string, blob: Blob): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([blob], nome, { type: blob.type })] });
  } catch {
    return false;
  }
}

/** Compartilha pelo menu do celular. Devolve false se a pessoa cancelou ou não deu. */
export async function compartilharArquivo(
  nome: string,
  blob: Blob,
  texto?: string,
): Promise<boolean> {
  try {
    await navigator.share({
      files: [new File([blob], nome, { type: blob.type })],
      ...(texto ? { text: texto } : {}),
    });
    return true;
  } catch {
    return false;
  }
}
