import type { HTMLAttributes } from 'react';

interface EyebrowProps extends HTMLAttributes<HTMLSpanElement> {
  /** Usar sobre fundo escuro (Section tone="forest") — mantém contraste AA. */
  inverted?: boolean;
}

/** Rótulo pequeno em versalete usado acima de títulos de seção. */
/**
 * Decisão do proprietário em 07/12/2026: o site não usa rótulos pequenos em
 * caixa alta ("IRRIGASOLAR ENGENHARIA", "SOLUÇÕES" etc.). O componente foi
 * mantido para não reescrever as páginas internas, mas não desenha nada.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function Eyebrow(_props: EyebrowProps) {
  return null;
}
