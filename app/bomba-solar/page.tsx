import type { Metadata } from 'next';
import { PaginaCaptura } from '@/components/captacao/PaginaCaptura';

export const metadata: Metadata = {
  title: 'Bomba solar de 15 cv pra cima, sem rede e sem diesel',
  description: 'Irrigação solar com IrrigaBox para bomba de 15 cv pra cima. Responda em uns 4 minutos e o engenheiro monta a sua proposta.',
  alternates: { canonical: '/bomba-solar' },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PaginaCaptura linha="irrigacao" />;
}
