'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';
import { whatsappLinkWith } from '@/lib/contato';
import { cn } from '@/lib/cn';

/**
 * Home de 07/12/2026, aprovada pelo proprietário. Fala com o produtor, na
 * linguagem do Instagram da Irriga: marrom e amarelo, títulos em Anton, faixa
 * amarela em seta, blocos alternando branco e marrom e uma única chamada
 * ("Chame o Engenheiro!"). As três imagens da abertura e a da IrrigaBox são
 * conceituais; o portfólio usa só fotos reais.
 */

const WA = whatsappLinkWith('Olá! Vim pelo site da Irrigasolar e quero falar com o engenheiro.');
const WA_PLAQUINHA = whatsappLinkWith('Olá! Vim pelo site da Irrigasolar. Vou mandar a foto da plaquinha do motor da minha bomba.');
const WA_BATERIA = whatsappLinkWith('Olá! Vim pelo site da Irrigasolar e quero fazer a conta da bateria para a minha fazenda.');
const WA_IRRIGABOX = whatsappLinkWith('Olá! Vim pelo site da Irrigasolar e quero saber mais sobre a IrrigaBox.');

const slides = [
  {
    title: 'Água e energia para o homem do campo',
    band: 'Usina solar, bateria e irrigação na mesma fazenda.',
    src: '/assets/visuals/home-usina-bateria-pivo.webp',
    alt: 'Imagem conceitual: usina solar de solo, contêineres de bateria e pivô irrigando a lavoura',
  },
  {
    title: 'Aviário, câmara fria, ordenha, silo',
    band: 'Faltou energia? A bateria assume.',
    src: '/assets/visuals/home-aviario-motor-solar.webp',
    alt: 'Imagem conceitual: aviário com silo, casa de máquinas com motor e bomba, placas solares e bateria',
  },
  {
    title: 'Bomba de 15 cv pra cima',
    band: 'Sem rede, sem diesel. Funciona ou não funciona?',
    src: '/assets/visuals/home-bateria-usina-pivo.webp',
    alt: 'Imagem conceitual: bateria ao lado de placas solares e pivô de irrigação',
  },
];

const btn =
  'inline-flex min-h-[52px] items-center justify-center rounded-md bg-cta px-7 py-4 text-lg font-extrabold text-graphite hover:bg-cta-hover transition-colors';
const btnOutline =
  'inline-flex min-h-[52px] items-center justify-center rounded-md border-2 border-paper px-7 py-4 text-lg font-bold text-paper hover:bg-paper hover:text-graphite transition-colors';
const wrap = 'mx-auto max-w-content px-5 md:px-8 lg:px-12';
const h2 = 'font-display text-4xl leading-[1.12] md:text-6xl';
const body = 'text-xl leading-relaxed md:text-[22px]';

function Numero({ n }: { n: string }) {
  return (
    <div className="seta self-start bg-cta py-1.5 pl-5 pr-14">
      <span className="font-display text-4xl text-graphite md:text-[44px]">{n}</span>
    </div>
  );
}

function Abertura() {
  const [i, setI] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer.current = setInterval(() => setI((v) => (v + 1) % slides.length), 6000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  function ir(n: number) {
    if (timer.current) clearInterval(timer.current);
    setI((n + slides.length) % slides.length);
  }

  return (
    <section aria-roledescription="carrossel" aria-label="Abertura" className="home-carousel relative h-[680px] overflow-hidden bg-forest md:h-[760px]">
      {slides.map((s, n) => (
        <div
          key={s.src}
          aria-hidden={i !== n}
          className={cn('absolute inset-0 transition-opacity duration-700', i === n ? 'opacity-100' : 'pointer-events-none opacity-0')}
        >
          <Image src={s.src} alt={s.alt} fill priority={n === 0} sizes="100vw" className="object-cover object-center" />
          <div aria-hidden className="home-carousel-shade absolute inset-0" />
          <div className={cn(wrap, 'relative flex h-full flex-col justify-end gap-6 pb-28')}>
            {n === 0 ? (
              <h1 className="max-w-[860px] font-display text-[44px] leading-[1.12] text-paper drop-shadow-[0_2px_18px_rgba(43,26,21,0.55)] md:text-7xl lg:text-[96px]">
                {s.title}
              </h1>
            ) : (
              <h2 className="max-w-[860px] font-display text-[44px] leading-[1.12] text-paper drop-shadow-[0_2px_18px_rgba(43,26,21,0.55)] md:text-7xl lg:text-[96px]">
                {s.title}
              </h2>
            )}
            <p className="seta -ml-5 max-w-[820px] bg-cta py-5 pl-5 pr-16 text-[17px] font-extrabold uppercase text-graphite md:-ml-8 md:pl-8 md:text-2xl lg:-ml-12 lg:pl-12">
              {s.band}
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href={WA}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={i === n ? 0 : -1}
                onClick={() => trackEvent('cta_diagnostico_click', { origem: 'hero' })}
                className={btn}
              >
                Chame o Engenheiro!
              </a>
              <Link href="/#obras" tabIndex={i === n ? 0 : -1} className={btnOutline}>
                Ver as obras
              </Link>
            </div>
          </div>
        </div>
      ))}

      <div className={cn(wrap, 'absolute inset-x-0 bottom-6 flex items-center gap-2')}>
        <button
          type="button"
          aria-label="Imagem anterior"
          onClick={() => ir(i - 1)}
          className="h-12 w-12 rounded-full border-2 border-paper bg-[rgba(43,26,21,0.35)] text-2xl text-paper"
        >
          ‹
        </button>
        {slides.map((s, n) => (
          <button
            key={s.src}
            type="button"
            aria-label={`Imagem ${n + 1}`}
            aria-current={i === n}
            onClick={() => ir(n)}
            className="flex h-11 w-11 items-center justify-center"
          >
            <span className={cn('h-3.5 w-3.5 rounded-full', i === n ? 'bg-cta' : 'bg-white/70')} />
          </button>
        ))}
        <button
          type="button"
          aria-label="Próxima imagem"
          onClick={() => ir(i + 1)}
          className="h-12 w-12 rounded-full border-2 border-paper bg-[rgba(43,26,21,0.35)] text-2xl text-paper"
        >
          ›
        </button>
      </div>
    </section>
  );
}

const obras = [
  {
    src: '/assets/portfolio/alfredo-seixas/01.webp',
    alt: 'Vista aérea da obra do cliente Alfredo',
    caso: true,
    a: '2 bombas',
    b: 'de 25 cv',
    texto: 'Em pleno funcionamento. Obra do cliente Alfredo.',
  },
  {
    src: '/assets/portfolio/gustavo-marshesan/01.webp',
    alt: 'Vista aérea da obra do cliente Gustavo',
    caso: false,
    a: 'Energia e água',
    b: 'no campo',
    texto: 'Usina solar, reservatório e lavoura. Obra do cliente Gustavo.',
  },
  {
    src: '/assets/portfolio/gustavo-marshesan/equipe-limpa.webp',
    alt: 'Equipe da Irrigasolar montando placas no campo',
    caso: false,
    a: 'A equipe',
    b: 'na montagem',
    texto: 'Placas indo pro lugar em obra da Irriga.',
  },
];

const passos = [
  { n: '01', t: 'A gente mede', d: 'Consumo, bomba, água que você precisa. Nada no chute.' },
  { n: '02', t: 'A gente faz a conta', d: 'Antes de falar em equipamento. Se não fecha, a gente avisa.' },
  { n: '03', t: 'A gente instala e acompanha', d: 'Serviço com 18 meses de garantia nos projetos com IrrigaBox.' },
];

const duvidas = [
  {
    p: 'Bomba solar precisa de bateria?',
    r: 'Não precisa. A bomba trabalha direto com o sol e a água fica guardada no reservatório. Bateria só entra se você precisar bombear fora do horário de sol.',
  },
  {
    p: 'Já tenho uma bomba. Posso usar a mesma?',
    r: 'Muitas vezes dá. A gente confere o motor e a plaquinha antes.',
  },
  {
    p: 'A bateria substitui o gerador?',
    r: 'Depende da fazenda. Em muitos casos a bateria assume na hora da queda e o gerador entra se a falta for longa. Os dois trabalham juntos. A gente faz a conta antes.',
  },
  {
    p: 'Por quantas horas a bateria segura?',
    r: 'Depende do tamanho da bateria e do que fica ligado. A gente calcula pra sua fazenda.',
  },
];

export function HomeProdutor() {
  return (
    <>
      <Abertura />

      <section aria-label="Parceria com a WEG" className="border-b-4 border-cta bg-paper py-7">
        <div className={cn(wrap, 'flex flex-wrap items-center gap-x-8 gap-y-4')}>
          {/* Logo oficial da WEG, sem redesenho; exibida pequena porque o arquivo fornecido tem 101×71 px. */}
          <Image src="/assets/img/logo-weg.png" alt="WEG" width={101} height={71} className="h-[56px] w-auto" />
          <div className="min-w-0 flex-1 basis-[320px]">
            <p className="font-display text-3xl leading-[1.12] text-forest md:text-4xl">
              Mais de 10 anos de parceria com a WEG
            </p>
            <p className="mt-1 text-lg md:text-xl">Inversor CFW500, kits solares e baterias WEG nos projetos da Irriga.</p>
          </div>
          <Link href="/#irrigabox" className="text-xl font-extrabold text-graphite underline underline-offset-4">
            Conheça a IrrigaBox →
          </Link>
        </div>
      </section>

      <section id="bomba" className="scroll-mt-20 bg-paper py-20 md:py-[88px]">
        <div className={cn(wrap, 'grid items-center gap-12 md:grid-cols-2')}>
          <div className="relative h-[300px] overflow-hidden rounded-lg md:h-[420px]">
            <Image
              src="/assets/visuals/offgrid-pivo-solar.webp"
              alt="Imagem conceitual: placas solares, casa de bombas na represa e pivô irrigando a lavoura"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-right"
            />
          </div>
          <div className="flex flex-col gap-5">
            <Numero n="01" />
            <h2 className={cn(h2, 'text-forest')}>
              Bomba solar <span className="grifo">sem rede, sem diesel</span>
            </h2>
            <p className={body}>
              Poço, rio, represa ou reservatório. A bomba trabalha com o sol e a água fica guardada. A Irriga faz bomba
              de 15 cv pra cima.
            </p>
            <p className={body}>Já tem bomba? Muitas vezes dá pra aproveitar. A gente confere antes.</p>
            <a href={WA_PLAQUINHA} target="_blank" rel="noopener noreferrer" className="text-xl font-extrabold text-graphite underline underline-offset-4">
              Mande a foto da plaquinha do motor →
            </a>
          </div>
        </div>
      </section>

      <section id="bateria" className="scroll-mt-20 bg-forest py-20 text-paper md:py-[88px]">
        <div className={cn(wrap, 'grid items-center gap-12 md:grid-cols-2')}>
          <div className="order-2 flex flex-col gap-5 md:order-1">
            <Numero n="02" />
            <h2 className={h2}>
              Bateria na fazenda <span className="text-cta">funciona ou não funciona?</span>
            </h2>
            <p className={cn(body, 'text-sand')}>
              Faltou energia? A bateria assume a bomba, a câmara fria, a ordenha, o silo. Por quantas horas, depende do
              tamanho. A gente calcula pra sua fazenda.
            </p>
            <p className={cn(body, 'text-sand')}>
              Tem fazenda em que a bateria não se paga. Se a conta não fecha, a gente avisa.
            </p>
            <a href={WA_BATERIA} target="_blank" rel="noopener noreferrer" className="text-xl font-extrabold text-cta underline underline-offset-4">
              Vamos fazer a conta da sua fazenda? →
            </a>
          </div>
          <div className="relative order-1 h-[300px] overflow-hidden rounded-lg md:order-2 md:h-[420px]">
            <Image
              src="/assets/visuals/home-bateria-usina-pivo.webp"
              alt="Imagem conceitual: contêineres de bateria ao lado de usina solar e pivô de irrigação"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-right"
            />
          </div>
        </div>
      </section>

      <section id="obras" className="scroll-mt-20 bg-paper py-20 md:py-[88px]">
        <div className={cn(wrap, 'flex flex-col gap-10')}>
          <h2 className={cn(h2, 'text-forest')}>
            Obra da Irriga <span className="grifo">é obra de verdade</span>
          </h2>
          <div className="grid gap-7 md:grid-cols-3">
            {obras.map((o) => (
              <article key={o.src} className="flex flex-col overflow-hidden rounded-lg bg-forest text-paper">
                <div className="relative h-[260px]">
                  <Image src={o.src} alt={o.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                </div>
                <div className="flex flex-col gap-2 p-6">
                  {o.caso && (
                    <div className="seta -ml-6 self-start bg-cta py-0.5 pl-3.5 pr-11">
                      <span className="font-display text-[26px] text-graphite">Case</span>
                    </div>
                  )}
                  <h3 className={cn('font-display leading-[1.12]', o.caso ? 'text-[44px]' : 'text-4xl')}>
                    {o.a} <span className="text-cta">{o.b}</span>
                  </h3>
                  <p className="text-lg text-sand">{o.texto}</p>
                </div>
              </article>
            ))}
          </div>
          <Link href="/projetos" className="self-start text-xl font-extrabold text-graphite underline underline-offset-4">
            Ver todas as obras →
          </Link>
        </div>
      </section>

      <section className="bg-cta py-16 text-graphite md:py-[72px]">
        <div className={cn(wrap, 'flex flex-col gap-8')}>
          <h2 className="font-display text-4xl leading-[1.12] md:text-[54px]">Como a Irriga trabalha</h2>
          <div className="grid gap-7 md:grid-cols-3">
            {passos.map((p) => (
              <div key={p.n}>
                <div className="font-display text-6xl">{p.n}</div>
                <h4 className="mb-2 mt-1 text-2xl">{p.t}</h4>
                <p className="text-[19px] leading-relaxed">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="irrigabox" className="scroll-mt-20 bg-paper py-20 md:py-[88px]">
        <div className={cn(wrap, 'grid items-center gap-12 md:grid-cols-[380px_1fr]')}>
          <div className="relative h-[420px] overflow-hidden rounded-lg md:h-[520px]">
            <Image
              src="/assets/visuals/irrigabox-quadro-campo.webp"
              alt="Imagem conceitual da IrrigaBox, o quadro da Irrigasolar, no campo"
              fill
              sizes="(min-width: 768px) 380px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-5">
            <h2 className={cn(h2, 'text-forest')}>
              IrrigaBox <span className="grifo">o quadro da Irriga</span>
            </h2>
            <p className={body}>
              Proteção, comando e montagem dos equipamentos elétricos num quadro só, pronto pro campo. Todo projeto de
              bombeamento da Irriga sai com IrrigaBox.
            </p>
            <p className={body}>Por dentro vai o inversor WEG CFW500, que comanda a bomba.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-lg bg-forest px-6 py-5">
                <div className="font-display text-[56px] leading-none text-cta">18 meses</div>
                <p className="mt-2 text-lg text-sand">de garantia no serviço, com IrrigaBox</p>
              </div>
              <div className="rounded-lg border-2 border-forest px-6 py-5">
                <div className="font-display text-[56px] leading-none text-forest">2 meses</div>
                <p className="mt-2 text-lg">de garantia no serviço, sem IrrigaBox</p>
              </div>
            </div>
            <a href={WA_IRRIGABOX} target="_blank" rel="noopener noreferrer" className="text-xl font-extrabold text-graphite underline underline-offset-4">
              Pergunte ao engenheiro sobre a IrrigaBox →
            </a>
          </div>
        </div>
      </section>

      <section className="bg-forest py-20 text-paper md:py-[88px]">
        <div className={cn(wrap, 'grid items-center gap-12 md:grid-cols-[360px_1fr]')}>
          <div className="relative h-[400px] overflow-hidden rounded-lg">
            <Image
              src="/assets/team/marcus-bonassi.webp"
              alt="Marcus Bonassi, engenheiro eletricista, em obra"
              fill
              sizes="(min-width: 768px) 360px, 100vw"
              className="object-cover object-top"
            />
          </div>
          <div className="flex flex-col gap-5">
            <h2 className={h2}>
              E aí, produtor? <span className="text-cta">Quem responde é o engenheiro</span>
            </h2>
            <p className={cn(body, 'text-sand')}>
              Marcus Bonassi, engenheiro eletricista. É ele quem olha a sua bomba, faz a conta e acompanha a obra.
            </p>
            <a
              href={WA}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('cta_diagnostico_click', { origem: 'engenheiro' })}
              className={cn(btn, 'self-start')}
            >
              Chame o Engenheiro!
            </a>
          </div>
        </div>
      </section>

      <section id="duvidas" className="scroll-mt-20 bg-paper py-20 md:py-[88px]">
        <div className={cn(wrap, 'flex flex-col gap-7')}>
          <h2 className={cn(h2, 'text-forest')}>
            Dúvida <span className="grifo">de produtor</span>
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {duvidas.map((d) => (
              <div key={d.p} className="rounded-lg border-2 border-forest p-6">
                <h4 className="mb-2 text-[22px] leading-snug">{d.p}</h4>
                <p className="text-[19px] leading-relaxed">{d.r}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
