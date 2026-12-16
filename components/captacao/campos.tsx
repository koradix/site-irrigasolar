'use client';

import { useId } from 'react';
import { cn } from '@/lib/cn';

/** Peças do formulário de captação: botões grandes (48 px ou mais), opções em botão, "Não sei" à mão. */

export const btnPrincipal =
  'inline-flex min-h-[56px] w-full items-center justify-center rounded-md bg-cta px-6 py-4 text-lg font-extrabold text-graphite transition-colors hover:bg-cta-hover disabled:opacity-50 sm:w-auto';
export const btnSecundario =
  'inline-flex min-h-[52px] items-center justify-center rounded-md border-2 border-forest px-5 py-3 text-base font-bold text-forest transition-colors hover:bg-forest hover:text-paper';
export const btnLink = 'min-h-[48px] px-2 text-base font-bold text-forest underline underline-offset-4';

export function Pergunta({ titulo, porque, children }: { titulo: string; porque?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-xl font-extrabold leading-snug text-graphite md:text-2xl">{titulo}</legend>
      {porque && <p className="-mt-1 text-[15px] text-graphite/70">Por que pedimos isso: {porque}</p>}
      {children}
    </fieldset>
  );
}

interface Opcao {
  v: string;
  l: string;
}

export function Opcoes({
  opcoes,
  valor,
  onChange,
  colunas = 1,
}: {
  opcoes: readonly Opcao[];
  valor?: string;
  onChange: (v: string) => void;
  colunas?: 1 | 2 | 3 | 4;
}) {
  return (
    <div
      className={cn(
        'grid gap-2.5',
        colunas === 2 && 'grid-cols-2',
        colunas === 3 && 'grid-cols-3',
        colunas === 4 && 'grid-cols-3 sm:grid-cols-4',
      )}
    >
      {opcoes.map((o) => {
        const ativo = valor === o.v;
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={ativo}
            onClick={() => onChange(o.v)}
            className={cn(
              'min-h-[56px] rounded-md border-2 px-4 py-3 text-left text-[17px] font-bold transition-colors',
              colunas > 2 && 'text-center',
              ativo ? 'border-forest bg-forest text-paper' : 'border-rule bg-paper text-graphite hover:border-forest',
            )}
          >
            {o.l}
          </button>
        );
      })}
    </div>
  );
}

export function OpcoesMultiplas({
  opcoes,
  valores,
  onChange,
}: {
  opcoes: readonly Opcao[];
  valores: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {opcoes.map((o) => {
        const ativo = valores.includes(o.v);
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={ativo}
            onClick={() => onChange(ativo ? valores.filter((x) => x !== o.v) : [...valores, o.v])}
            className={cn(
              'flex min-h-[56px] min-w-0 items-center gap-2 rounded-md border-2 px-3 py-3 text-left text-[15px] font-bold leading-tight transition-colors [overflow-wrap:anywhere] sm:text-[16px]',
              ativo ? 'border-forest bg-forest text-paper' : 'border-rule bg-paper text-graphite hover:border-forest',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 text-sm',
                ativo ? 'border-cta bg-cta text-graphite' : 'border-rule',
              )}
            >
              {ativo ? '✓' : ''}
            </span>
            {o.l}
          </button>
        );
      })}
    </div>
  );
}

export function CampoNumero({
  rotulo,
  sufixo,
  valor,
  onChange,
  dica,
}: {
  rotulo: string;
  sufixo?: string;
  valor?: number;
  onChange: (v?: number) => void;
  dica?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-bold text-graphite">
        {rotulo}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          value={valor ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          className="min-h-[56px] w-40 rounded-md border-2 border-rule bg-paper px-4 text-lg font-bold text-graphite focus:border-forest focus:outline-none"
        />
        {sufixo && <span className="text-lg font-bold text-graphite/70">{sufixo}</span>}
      </div>
      {dica && <p className="text-sm text-graphite/65">{dica}</p>}
    </div>
  );
}

export function CampoTexto({
  rotulo,
  valor,
  onChange,
  tipo = 'text',
  placeholder,
  autoComplete,
  erro,
}: {
  rotulo: string;
  valor?: string;
  onChange: (v: string) => void;
  tipo?: 'text' | 'tel';
  placeholder?: string;
  autoComplete?: string;
  erro?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-bold text-graphite">
        {rotulo}
      </label>
      <input
        id={id}
        type={tipo}
        inputMode={tipo === 'tel' ? 'tel' : undefined}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={valor ?? ''}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!erro}
        className={cn(
          'min-h-[56px] w-full rounded-md border-2 bg-paper px-4 text-lg text-graphite focus:outline-none',
          erro ? 'border-[#b3261e]' : 'border-rule focus:border-forest',
        )}
      />
      {erro && (
        <p role="alert" className="text-sm font-semibold text-[#b3261e]">
          {erro}
        </p>
      )}
    </div>
  );
}

export function mascaraWhatsapp(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function Progresso({ etapas, atual, detalhe }: { etapas: string[]; atual: number; detalhe?: string }) {
  return (
    <div>
      <div className="flex gap-1.5" aria-hidden>
        {etapas.map((e, i) => (
          <div key={e} className={cn('h-2.5 flex-1 rounded-full', i <= atual ? 'bg-cta' : 'bg-rule')} />
        ))}
      </div>
      <p className="mt-2 text-sm font-bold text-graphite/70">
        Etapa {atual + 1} de {etapas.length}: {etapas[atual]}
        {detalhe && <span className="font-semibold text-graphite/60"> · {detalhe}</span>}
      </p>
    </div>
  );
}

export function MedidorPrecisao({ valor }: { valor: number }) {
  const pct = Math.max(10, Math.min(100, Math.round(valor)));
  return (
    <div className="rounded-md bg-sand px-4 py-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[15px] font-extrabold text-graphite">Precisão da sua proposta</span>
        <span className="font-display text-2xl text-forest">{pct}%</span>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-paper">
        <div className="h-full rounded-full bg-forest transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-sm text-graphite/70">Sobe com a conta de luz, a plaquinha do motor e a distância.</p>
    </div>
  );
}
