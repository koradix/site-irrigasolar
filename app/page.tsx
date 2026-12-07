import type { Metadata } from 'next';
import { HomeProdutor } from '@/components/marketing/HomeProdutor';

export const metadata: Metadata = {
  title: 'Irrigasolar | Água e energia para o homem do campo',
  description:
    'Bomba solar de 15 cv pra cima, sem rede e sem diesel, e bateria para fazenda e agroindústria. Fale com o engenheiro da Irrigasolar.',
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <HomeProdutor />;
}
