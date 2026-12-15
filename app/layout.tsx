import type { Metadata } from 'next';
import { Anton, Manrope, IBM_Plex_Mono } from 'next/font/google';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppFloat } from '@/components/layout/WhatsAppFloat';
import { SiteChrome } from '@/components/layout/SiteChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { organizationSchema, websiteSchema } from '@/lib/schema';
import { SITE_URL, SITE_NAME } from '@/content/site';
import './globals.css';

// Fontes (decisão do proprietário em 07/12/2026, mesma linha do Instagram):
// Anton (títulos, estilo Impact) + Manrope (texto e interface) + IBM Plex Mono
// (números técnicos). As variáveis CSS mantêm os nomes antigos (--font-archivo,
// --font-plex-sans) para não reescrever tailwind.config.ts nem as páginas internas.
const archivo = Anton({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-archivo',
  display: 'swap',
});

const plexSans = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plex-sans',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Água e energia para o homem do campo`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Engenharia de energia para operações críticas do agronegócio: armazenamento em baterias (BESS), energia solar e irrigação off-grid, projetados sob medida para cada propriedade.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Água e energia para o homem do campo`,
    description:
      'Projetos de armazenamento em baterias, energia solar e irrigação off-grid para proteger operações críticas do agronegócio.',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | Água e energia para o homem do campo`,
    description:
      'Projetos de armazenamento em baterias, energia solar e irrigação off-grid para proteger operações críticas do agronegócio.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${plexSans.variable} ${plexMono.variable}`}>
      <body className="bg-paper text-graphite font-sans antialiased">
        <JsonLd data={organizationSchema()} />
        <JsonLd data={websiteSchema()} />
        <a href="#conteudo-principal" className="skip-link">
          Pular para o conteúdo
        </a>
        <SiteChrome header={<Header />} footer={<Footer />} extra={<WhatsAppFloat />}>
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
