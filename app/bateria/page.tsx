import type { Metadata } from 'next';
import { PaginaCaptura } from '@/components/captacao/PaginaCaptura';

export const metadata: Metadata = {
  title: 'Bateria na fazenda e na indústria: funciona ou não funciona?',
  description: 'Bateria para conta alta na ponta, multa de demanda e energia que cai. Mande a conta de luz e o engenheiro faz a conta.',
  alternates: { canonical: '/bateria' },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PaginaCaptura linha="bateria" />;
}
