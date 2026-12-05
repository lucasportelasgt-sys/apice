import { useMemo } from 'react';
import type { FormAnamnese } from '@apice/core';
import { NIVEL_NOME, analisar } from '@apice/motor';

const NOMES: Record<string, string> = {
  bloqueio: 'bloqueio',
  liberacao: 'liberação médica',
  atencao: 'atenção',
  info: 'informação',
};
const CLASSES: Record<string, string> = {
  bloqueio: 'ap-chip--perigo',
  liberacao: 'ap-chip--perigo',
  atencao: 'ap-chip--aviso',
  info: '',
};

/** Resumo da triagem (igual a `atualizarTriagem()`): alertas por nível, nível e perfis. */
export function ResumoTriagem({ form }: { form: FormAnamnese }) {
  const ctx = useMemo(() => {
    try {
      return analisar(structuredClone(form));
    } catch {
      return null;
    }
  }, [form]);
  if (!ctx) return null;
  const c: Record<string, number> = { bloqueio: 0, liberacao: 0, atencao: 0, info: 0 };
  for (const a of ctx.alertas) c[a.nivel] = (c[a.nivel] ?? 0) + 1;
  const tem = Object.keys(c).filter((k) => c[k]);
  return (
    <div className="ap-triagem" aria-live="polite">
      {tem.length ? (
        tem.map((k) => (
          <span key={k} className={`ap-chip ${CLASSES[k]}`}>
            {c[k]} {NOMES[k]}
          </span>
        ))
      ) : (
        <span className="ap-chip ap-chip--sucesso">Triagem sem restrições</span>
      )}
      <span className="ap-etiqueta">
        Nível: {NIVEL_NOME[ctx.nivel]}
        {ctx.perfis.length ? ' · ' + ctx.perfis.slice(0, 3).join(', ') : ''}
      </span>
    </div>
  );
}
