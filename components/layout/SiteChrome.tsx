'use client';

import { usePathname } from 'next/navigation';

/** Páginas de captura dos anúncios: um objetivo só, sem menu, sem rodapé do site, sem link de saída. */
export const PAGINAS_DE_CAPTURA = ['/bomba-solar', '/bateria'];

export function SiteChrome({
  header,
  footer,
  extra,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  extra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const captura = PAGINAS_DE_CAPTURA.includes(pathname);
  return (
    <>
      {!captura && header}
      <main id="conteudo-principal">{children}</main>
      {!captura && footer}
      {!captura && extra}
    </>
  );
}
