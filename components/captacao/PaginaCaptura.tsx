'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { trackEvent } from '@/lib/analytics';
import { whatsappLinkWith } from '@/lib/contato';
import { NECESSIDADES, type CvOpcao, type Linha, type Pedido } from '@/lib/captacao/tipos';
import { CV_BOTOES, FormularioCaptacao } from './FormularioCaptacao';

/**
 * Página de captura dos anúncios (fluxo validado em 15/12/2026). Um objetivo
 * só: o produtor preencher o formulário. Sem menu, sem link de saída; o
 * WhatsApp aparece só como link discreto para quem não quer preencher.
 * Nenhum preço, economia, prazo de retorno ou horas de operação.
 */

const wrap = 'mx-auto max-w-content px-5 md:px-8 lg:px-12';
const h2 = 'font-display text-4xl leading-[1.12] md:text-6xl';
const corpo = 'text-xl leading-relaxed md:text-[22px]';

function Faixa({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'seta -ml-5 max-w-[760px] bg-cta py-4 pl-5 pr-16 text-[17px] font-extrabold uppercase text-graphite md:-ml-8 md:pl-8 md:text-2xl lg:-ml-12 lg:pl-12',
        className,
      )}
    >
      {children}
    </p>
  );
}

function Foto({ src, alt, className, prioridade }: { src: string; alt: string; className?: string; prioridade?: boolean }) {
  return (
    <div className={cn('relative overflow-hidden rounded-lg', className)}>
      <Image src={src} alt={alt} fill priority={prioridade} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
    </div>
  );
}

export function PaginaCaptura({ linha }: { linha: Linha }) {
  const [inicial, setInicial] = useState<Partial<Pedido> | undefined>(undefined);
  const [chave, setChave] = useState(0);
  const formRef = useRef<HTMLDivElement>(null);
  const irrigacao = linha === 'irrigacao';
  const waDireto = whatsappLinkWith(
    irrigacao
      ? 'Olá! Vim pela página da bomba solar e prefiro falar direto com o engenheiro.'
      : 'Olá! Vim pela página da bateria e prefiro falar direto com o engenheiro.',
  );

  function comecar(patch: Partial<Pedido>) {
    setInicial(patch);
    setChave((c) => c + 1);
    trackEvent('cta_diagnostico_click', { origem: 'captura_abertura', linha });
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  return (
    <div className="bg-paper text-graphite">
      {/* 1. Abertura */}
      <section className="relative overflow-hidden bg-forest">
        <div className="absolute inset-0">
          <Image
            src={irrigacao ? '/assets/portfolio/aline-ac-almeida/02.webp' : '/assets/visuals/home-aviario-motor-solar.webp'}
            alt={
              irrigacao
                ? 'Obra da Irriga: placas solares ao lado da casa de bomba, na beira do açude'
                : 'Imagem conceitual: aviário com casa de máquinas, placas solares e bateria'
            }
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div aria-hidden className="home-carousel-shade absolute inset-0" />
        </div>
        <div className={cn(wrap, 'relative flex min-h-[640px] flex-col justify-end gap-6 pb-12 pt-5 md:min-h-[720px]')}>
          <div className="mb-auto pb-8">
            <Image
              src="/assets/img/logo-irrigasolar-oficial.webp"
              alt="Irrigasolar"
              width={960}
              height={377}
              priority
              className="h-10 w-auto md:h-12"
            />
          </div>
          <h1 className="max-w-[900px] font-display text-[44px] leading-[1.1] text-paper drop-shadow-[0_2px_18px_rgba(43,26,21,0.55)] md:text-7xl">
            {irrigacao ? 'Bomba de 15 cv pra cima. Sem rede, sem diesel.' : 'Bateria na fazenda: funciona ou não funciona?'}
          </h1>
          <Faixa>{irrigacao ? 'Quer liberdade pra irrigar?' : 'Conta alta na ponta? Energia que cai?'}</Faixa>
          <div className="max-w-[760px] rounded-lg bg-[#ffffff] p-5 shadow-card md:p-6">
            <p className="text-xl font-extrabold text-graphite md:text-2xl">
              {irrigacao ? 'Qual o tamanho da sua bomba?' : 'O que mais pesa hoje?'}
            </p>
            {irrigacao ? (
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {CV_BOTOES.map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => comecar({ cv: o.v as CvOpcao })}
                    className="min-h-[52px] rounded-md border-2 border-forest bg-paper px-1 text-[15px] font-extrabold text-forest hover:bg-forest hover:text-paper"
                  >
                    {o.l}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-3 grid gap-2">
                {NECESSIDADES.filter((n) => n.linha === 'bateria').map((n) => (
                  <button
                    key={n.v}
                    type="button"
                    onClick={() => comecar({ necessidade: n.v })}
                    className="min-h-[52px] rounded-md border-2 border-forest bg-paper px-4 text-left text-[17px] font-extrabold text-forest hover:bg-forest hover:text-paper"
                  >
                    {n.l}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-3 text-sm font-semibold text-graphite/70">
              {irrigacao ? 'Em cv. Abaixo de 10 cv a gente ainda não atende.' : 'Responda em uns 4 minutos e o engenheiro faz a conta.'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Projeto personalizado */}
      <section className="bg-forest py-16 text-paper md:py-20">
        <div className={cn(wrap, 'max-w-[900px] space-y-5')}>
          <h2 className={h2}>
            {irrigacao ? 'Cada fazenda é um projeto' : 'Sem a conta de luz não tem proposta de bateria'}
          </h2>
          <p className={corpo}>
            {irrigacao
              ? 'A proposta sai dos dados que você mandar. Responda com cuidado: leva uns 4 minutos e evita ida e volta.'
              : 'A bateria só se paga quando a conta mostra onde está o custo. Separe uma conta recente: ela já traz o histórico de 12 meses.'}
          </p>
        </div>
      </section>

      {/* 3. Como funciona / o que a bateria resolve */}
      <section className="py-16 md:py-20">
        <div className={cn(wrap, 'grid items-center gap-10 md:grid-cols-2')}>
          <div className="space-y-5">
            <h2 className={cn(h2, 'text-forest')}>{irrigacao ? 'Como funciona' : 'O que a bateria resolve'}</h2>
            {irrigacao ? (
              <>
                <p className={corpo}>
                  Placas solares, inversor e IrrigaBox. A bomba trabalha com o sol, <span className="grifo">sem conta de luz e sem diesel</span>.
                </p>
                <p className="flex items-center gap-4 text-lg font-bold">
                  <Image src="/assets/img/logo-weg.png" alt="WEG" width={101} height={71} className="h-12 w-auto" />
                  Mais de 10 anos de parceria com a WEG.
                </p>
              </>
            ) : (
              <ul className="space-y-4">
                {[
                  ['Energia na hora mais cara', 'a bateria entra no horário de ponta.'],
                  ['Queda de energia', 'segura o que não pode parar.'],
                  ['Carga que não pode parar', 'aviário, ordenha, câmara fria, bombas.'],
                ].map(([a, b]) => (
                  <li key={a} className="border-l-4 border-cta pl-4">
                    <p className="text-xl font-extrabold text-forest">{a}</p>
                    <p className="text-lg">{b}</p>
                  </li>
                ))}
                <li className="pt-2 text-xl font-extrabold">Se a conta não fecha, a gente avisa.</li>
              </ul>
            )}
          </div>
          <Foto
            src={irrigacao ? '/assets/portfolio/alfredo-seixas/01.webp' : '/assets/visuals/bess-silos-agro.webp'}
            alt={irrigacao ? 'Vista aérea das placas solares na obra do cliente Alfredo' : 'Imagem conceitual: contêineres de bateria ao lado dos silos'}
            className="h-[300px] md:h-[440px]"
          />
        </div>
      </section>

      {irrigacao && (
        <>
          {/* 4. IrrigaBox */}
          <section className="bg-sand py-16 md:py-20">
            <div className={cn(wrap, 'grid items-center gap-10 md:grid-cols-2')}>
              <Foto src="/assets/visuals/irrigabox-quadro-campo.webp" alt="Imagem conceitual da IrrigaBox no campo" className="h-[340px] md:h-[480px]" />
              <div className="space-y-5">
                <h2 className={cn(h2, 'text-forest')}>IrrigaBox</h2>
                <p className="text-2xl font-extrabold">O primeiro quadro casinha do Brasil.</p>
                <p className={corpo}>Proteção, comando e montagem elétrica num quadro só. A obra é entregue sem alvenaria.</p>
                <div className="flex flex-wrap gap-8 pt-2">
                  <p>
                    <span className="font-display text-6xl text-forest">18 meses</span>
                    <span className="block text-lg font-bold">de garantia no serviço com IrrigaBox</span>
                  </p>
                  <p>
                    <span className="font-display text-6xl text-graphite/45">2 meses</span>
                    <span className="block text-lg font-bold">sem IrrigaBox</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 5. Monitoramento à distância */}
          <section className="bg-forest py-14 text-paper">
            <div className={cn(wrap, 'max-w-[900px] space-y-4')}>
              <h2 className="font-display text-4xl leading-[1.12] md:text-5xl">Monitoramento à distância</h2>
              <p className={corpo}>
                Opcional. Você acompanha a bomba pelo celular e a engenharia atende à distância.
              </p>
              <p className="text-base text-paper/75">Precisa de internet no local da bomba.</p>
            </div>
          </section>
        </>
      )}

      {/* 6. CASE */}
      <section className="py-16 md:py-20">
        <div className={cn(wrap, 'grid items-center gap-10 md:grid-cols-2')}>
          <Foto src="/assets/portfolio/alfredo-seixas/02.webp" alt="Placas solares da obra do cliente Alfredo, vista de cima" className="h-[300px] md:h-[420px]" />
          <div className="space-y-4">
            <div className="seta self-start bg-cta py-1 pl-4 pr-12" style={{ display: 'inline-block' }}>
              <span className="font-display text-3xl text-graphite">Case</span>
            </div>
            <h2 className={cn(h2, 'text-forest')}>Alfredo: 2 bombas de 25 cv</h2>
            <p className={corpo}>Em pleno funcionamento.</p>
          </div>
        </div>
      </section>

      {/* 7. Como a Irriga trabalha */}
      <section className="bg-forest py-16 text-paper md:py-20">
        <div className={cn(wrap, 'grid items-center gap-10 md:grid-cols-2')}>
          <div className="space-y-6">
            <h2 className={h2}>Como a Irriga trabalha</h2>
            <ol className="space-y-4">
              {['A gente mede.', 'A gente faz a conta.', 'A gente instala e acompanha.'].map((t, i) => (
                <li key={t} className="flex items-center gap-4">
                  <span className="seta bg-cta py-0.5 pl-3 pr-9 font-display text-3xl text-graphite">{i + 1}</span>
                  <span className="text-2xl font-extrabold">{t}</span>
                </li>
              ))}
            </ol>
            <p className={corpo}>Equipe própria viaja e instala em todo o Brasil.</p>
            <p className="text-2xl font-extrabold text-cta">Se a conta não fecha, a gente avisa.</p>
          </div>
          <Foto src="/assets/portfolio/gustavo-marshesan/equipe-limpa.webp" alt="Equipe da Irriga montando a estrutura das placas" className="h-[320px] md:h-[440px]" />
        </div>
      </section>

      {/* 8. Quem responde é o engenheiro */}
      <section className="py-16 md:py-20">
        <div className={cn(wrap, 'grid items-center gap-10 md:grid-cols-[360px_1fr]')}>
          <Foto src="/assets/team/marcus-bonassi.webp" alt="Marcus Bonassi, engenheiro eletricista" className="h-[380px]" />
          <div className="space-y-4">
            <h2 className={cn(h2, 'text-forest')}>Quem responde é o engenheiro</h2>
            <p className={corpo}>Marcus Bonassi, engenheiro eletricista, assina a proposta.</p>
          </div>
        </div>
      </section>

      {/* 9. Formulário */}
      <section id="formulario" className="bg-sand py-14 md:py-20">
        <div ref={formRef} className={cn(wrap, 'max-w-[760px] scroll-mt-4')}>
          <h2 className={cn(h2, 'mb-2 text-forest')}>Peça a sua proposta</h2>
          <p className="mb-8 text-lg">Uns 4 minutos no celular. Onde não souber, toque em &quot;Não sei&quot;.</p>
          <FormularioCaptacao key={chave} linha={linha} inicial={inicial} />
          <p className="mt-6 text-center text-[15px] text-graphite/70">
            <a
              href={waDireto}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { origem: 'captura_link_discreto', linha })}
              className="underline underline-offset-4"
            >
              Prefiro falar no WhatsApp
            </a>
          </p>
        </div>
      </section>

      {/* 10. Rodapé */}
      <footer className="bg-graphite py-12 text-paper">
        <div className={cn(wrap, 'space-y-3')}>
          <p className="font-display text-3xl leading-[1.12] md:text-4xl">
            Água e energia <span className="text-cta">para o homem do campo.</span>
          </p>
          <p className="text-base text-paper/75">Conceição do Jacuípe/BA. Atendimento em todo o Brasil.</p>
        </div>
      </footer>
    </div>
  );
}
