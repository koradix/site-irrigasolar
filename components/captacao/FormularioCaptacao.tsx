'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { FileUploadField } from '@/components/orcamento/FileUploadField';
import { trackEvent } from '@/lib/analytics';
import { whatsappLinkWith } from '@/lib/contato';
import { cn } from '@/lib/cn';
import {
  ATIVIDADES,
  CV_OPCOES,
  DECISORES,
  MONITORAMENTO,
  NAO_PODE_PARAR,
  NECESSIDADES,
  PAGAMENTO,
  PESO_DECISAO,
  PLACAS_ONDE,
  PRAZOS,
  QUEDAS,
  TENSOES,
  UFS,
  USO_HOJE,
  type CvOpcao,
  type Linha,
  type Pedido,
} from '@/lib/captacao/tipos';
import {
  PRAZO_PROPOSTA_DIAS_UTEIS,
  cvNumero,
  mensagemWhatsapp,
  preDimensionar,
  qualificar,
  resumoPedido,
  triar,
  type Triagem,
} from '@/lib/captacao/regras';
import type { CaptacaoResponse } from '@/app/api/captacao/route';
import {
  CampoNumero,
  CampoTexto,
  MedidorPrecisao,
  Opcoes,
  OpcoesMultiplas,
  Pergunta,
  Progresso,
  btnLink,
  btnPrincipal,
  btnSecundario,
  mascaraWhatsapp,
} from './campos';

type Tela =
  | 'q_porte'
  | 'q_necessidade'
  | 'q_atividade'
  | 'q_demanda'
  | 'q_queda'
  | 'q_uf'
  | 'q_prazo'
  | 'q_decisor'
  | 'qualificado'
  | 'fora'
  | 'pesquisando'
  | 'e1'
  | 'e2'
  | 'e3'
  | 'resultado';

const SEQUENCIA: Record<Linha, Tela[]> = {
  irrigacao: ['q_porte', 'q_atividade', 'q_uf', 'q_prazo', 'q_decisor'],
  bateria: ['q_necessidade', 'q_atividade', 'q_demanda', 'q_queda', 'q_uf', 'q_prazo', 'q_decisor'],
};

const CV_ROTULO: Record<CvOpcao, string> = {
  menos_10: 'Menos de 10',
  '10_14': '10 a 14',
  '15': '15',
  '20': '20',
  '25': '25',
  '30': '30',
  '40': '40',
  '50': '50',
  '60': '60',
  '75': '75',
  '100': '100',
  outro: 'Outro',
};
export const CV_BOTOES = CV_OPCOES.map((v) => ({ v, l: CV_ROTULO[v] }));

const SIM_NAO = [
  { v: 'sim', l: 'Sim' },
  { v: 'nao', l: 'Não' },
];

function gerarId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `p${Date.now()}${Math.random().toString(36).slice(2)}`;
  }
}

interface Props {
  linha: Linha;
  /** Resposta dada na abertura da página (tamanho da bomba ou necessidade). */
  inicial?: Partial<Pedido>;
}

export function FormularioCaptacao({ linha, inicial }: Props) {
  const chaveRascunho = `irrigasolar-captacao-${linha}`;
  const seq = SEQUENCIA[linha];
  const [pedido, setPedido] = useState<Pedido>(() => ({
    necessidade: linha === 'irrigacao' ? 'irrigar' : undefined,
    atividades: [],
    ...inicial,
  }));
  const [tela, setTela] = useState<Tela>(() => {
    if (linha === 'irrigacao' && inicial?.cv) return inicial.cv === 'menos_10' ? 'fora' : inicial.cv === 'outro' ? 'q_porte' : seq[1];
    if (linha === 'bateria' && inicial?.necessidade) return seq[1];
    return seq[0];
  });
  const [pastaId] = useState(gerarId);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [errosContato, setErrosContato] = useState<Record<string, string>>({});
  const [resultado, setResultado] = useState<{ numero: string; triagem: Triagem } | null>(null);
  const topo = useRef<HTMLDivElement>(null);
  const primeiraTela = useRef(true);

  // Rascunho salvo no aparelho e origem do anúncio.
  useEffect(() => {
    trackEvent('captacao_inicio', { linha });
    const q = new URLSearchParams(window.location.search);
    const origem = {
      utm_source: q.get('utm_source') ?? undefined,
      utm_medium: q.get('utm_medium') ?? undefined,
      utm_campaign: q.get('utm_campaign') ?? undefined,
      pagina: window.location.pathname,
    };
    let salvo: Pedido = {};
    try {
      salvo = JSON.parse(localStorage.getItem(chaveRascunho) ?? '{}') as Pedido;
    } catch {
      salvo = {};
    }
    setPedido((p) => ({ ...salvo, ...p, origem, atividades: p.atividades?.length ? p.atividades : salvo.atividades ?? [] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resultado) return;
    try {
      localStorage.setItem(chaveRascunho, JSON.stringify(pedido));
    } catch {
      // Rascunho é conveniência; nunca quebra o formulário.
    }
  }, [pedido, resultado, chaveRascunho]);

  useEffect(() => {
    if (primeiraTela.current) {
      primeiraTela.current = false;
      return;
    }
    topo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    topo.current?.focus({ preventScroll: true });
  }, [tela]);

  const set = (patch: Partial<Pedido>) => setPedido((p) => ({ ...p, ...patch }));

  function proxima(atual: Tela, p: Pedido = pedido) {
    if (atual === 'q_porte' && p.cv === 'menos_10') return setTela('fora');
    if (atual === 'q_queda' && p.quedaParaProducao === 'nao') {
      // segue normalmente; frequência só é perguntada para quem disse sim
    }
    if (atual === 'q_prazo' && p.prazo === 'pesquisando') {
      trackEvent('captacao_qualificacao', { linha, resultado: 'pesquisando' });
      return setTela('pesquisando');
    }
    const i = seq.indexOf(atual);
    if (i >= 0 && i < seq.length - 1) return setTela(seq[i + 1]);
    if (atual === 'q_decisor') {
      trackEvent('captacao_qualificacao', { linha, resultado: qualificar(p) });
      return setTela('qualificado');
    }
  }

  function anterior() {
    const ordem: Tela[] = [...seq, 'qualificado', 'e1', 'e2', 'e3'];
    if (tela === 'fora') return setTela('q_porte');
    if (tela === 'pesquisando') return setTela('q_prazo');
    const i = ordem.indexOf(tela);
    if (i > 0) setTela(ordem[i - 1] === 'qualificado' ? 'q_decisor' : ordem[i - 1]);
  }

  /** Escolha de botão único que já avança, como no celular: um toque e segue. */
  function escolher(campo: keyof Pedido, valor: string) {
    const novo = { ...pedido, [campo]: valor } as Pedido;
    setPedido(novo);
    window.setTimeout(() => proxima(tela, novo), 160);
  }

  const precisao = useMemo(() => {
    let v = 25;
    if (pedido.tensao && pedido.tensao !== 'nao_sei') v += 10;
    if (pedido.correnteA || pedido.plaquinhaFotos?.length) v += 20;
    if (typeof pedido.distanciaM === 'number') v += 15;
    if (pedido.placasOnde && pedido.placasOnde !== 'nao_sei') v += 5;
    if (pedido.contaFotos?.length) v += 25;
    if (linha === 'bateria') {
      v = 20 + (pedido.contaFotos?.length ? 50 : 0) + (pedido.demandaKw ? 15 : 0) + (pedido.naoPodeParar?.length ? 15 : 0);
    }
    return v;
  }, [pedido, linha]);

  function validarContato(exigirTudo: boolean): boolean {
    const e: Record<string, string> = {};
    if (!pedido.nome || pedido.nome.trim().length < 2) e.nome = 'Escreva o seu nome';
    const dig = (pedido.whatsapp ?? '').replace(/\D/g, '');
    if (dig.length < 10) e.whatsapp = 'Confira o número com DDD';
    if (exigirTudo && !pedido.municipio?.trim()) e.municipio = 'Escreva o município';
    if (!pedido.consentimento) e.consentimento = 'Marque a autorização para a gente poder responder';
    setErrosContato(e);
    return Object.keys(e).length === 0;
  }

  async function enviar(exigirTudo: boolean, extra: Partial<Pedido> = {}) {
    if (!validarContato(exigirTudo)) return;
    const corpo: Pedido = { ...pedido, ...extra };
    setEnviando(true);
    setErro(null);
    let numero = '';
    let triagem: Triagem = triar(corpo);
    try {
      const res = await fetch('/api/captacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      const json = (await res.json()) as CaptacaoResponse;
      if (!json.success || !json.numero || !json.triagem) {
        setErro(json.error ?? 'Não foi possível enviar. Tente de novo.');
        setEnviando(false);
        return;
      }
      numero = json.numero;
      triagem = json.triagem;
    } catch {
      // Sem internet boa no campo: a resposta sai do mesmo jeito e o pedido segue pelo WhatsApp.
      numero = `IS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    }
    trackEvent('captacao_envio', { linha });
    trackEvent('captacao_resultado', { linha, resposta: triagem.resposta, classe: triagem.classe });
    try {
      localStorage.removeItem(chaveRascunho);
    } catch {
      // ok
    }
    setResultado({ numero, triagem });
    setEnviando(false);
    setTela('resultado');
  }

  const etapasRotulos = ['Começo', linha === 'irrigacao' ? 'Sua bomba' : 'Sua energia', 'Melhora a proposta', 'Seus dados'];
  const etapaAtual = tela.startsWith('q_') || tela === 'qualificado' ? 0 : tela === 'e1' ? 1 : tela === 'e2' ? 2 : 3;
  const mostraProgresso = !['fora', 'pesquisando', 'resultado'].includes(tela);
  const podeVoltar = tela !== seq[0] && tela !== 'resultado';

  const contato = (exigirTudo: boolean) => (
    <div className="space-y-4">
      <CampoTexto
        rotulo="Seu nome"
        valor={pedido.nome}
        onChange={(v) => set({ nome: v })}
        autoComplete="name"
        erro={errosContato.nome}
      />
      <CampoTexto
        rotulo="Seu WhatsApp, com DDD"
        tipo="tel"
        placeholder="(75) 99999-9999"
        valor={pedido.whatsapp}
        onChange={(v) => set({ whatsapp: mascaraWhatsapp(v) })}
        autoComplete="tel-national"
        erro={errosContato.whatsapp}
      />
      {exigirTudo && (
        <>
          <CampoTexto
            rotulo="Nome da propriedade (se tiver)"
            valor={pedido.propriedade}
            onChange={(v) => set({ propriedade: v })}
          />
          <CampoTexto
            rotulo="Município"
            valor={pedido.municipio}
            onChange={(v) => set({ municipio: v })}
            erro={errosContato.municipio}
          />
        </>
      )}
      <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-md bg-sand px-4 py-3">
        <input
          type="checkbox"
          checked={!!pedido.consentimento}
          onChange={(e) => set({ consentimento: e.target.checked })}
          className="mt-1 h-6 w-6 shrink-0 accent-[#4a2e26]"
        />
        <span className="text-[15px] leading-snug text-graphite">
          Autorizo a Irriga a usar estes dados e as fotos para preparar a proposta e falar comigo pelo WhatsApp. A conta de luz
          fica guardada em local fechado.
        </span>
      </label>
      {errosContato.consentimento && (
        <p role="alert" className="text-sm font-semibold text-[#b3261e]">
          {errosContato.consentimento}
        </p>
      )}
    </div>
  );

  const preDim = (() => {
    const cv = cvNumero(pedido.cv, pedido.cvOutro);
    if (linha !== 'irrigacao' || !cv) return null;
    return { cv, ...preDimensionar(cv) };
  })();

  return (
    <div ref={topo} tabIndex={-1} className="scroll-mt-4 space-y-6 outline-none">
      {mostraProgresso && <Progresso etapas={etapasRotulos} atual={etapaAtual} />}

      <div className="rounded-lg border-2 border-rule bg-paper p-5 shadow-card md:p-8">
        {/* ---------------- Etapa 0 · qualificação ---------------- */}
        {tela === 'q_porte' && (
          <Pergunta titulo="Qual o tamanho da sua bomba?" porque="cada motor recebe o seu conjunto solar.">
            <Opcoes
              opcoes={CV_BOTOES}
              valor={pedido.cv}
              colunas={4}
              onChange={(v) => (v === 'outro' ? set({ cv: 'outro' }) : escolher('cv', v))}
            />
            <p className="text-sm text-graphite/65">Em cv. Está na plaquinha do motor.</p>
            {pedido.cv === 'outro' && (
              <div className="flex flex-wrap items-end gap-3">
                <CampoNumero rotulo="Quantos cv?" sufixo="cv" valor={pedido.cvOutro} onChange={(v) => set({ cvOutro: v })} />
                <button
                  type="button"
                  className={btnSecundario}
                  disabled={!pedido.cvOutro}
                  onClick={() => {
                    const n = pedido.cvOutro ?? 0;
                    const ajustado: Pedido = { ...pedido, cv: n < 10 ? 'menos_10' : n < 15 ? '10_14' : 'outro' };
                    setPedido(ajustado);
                    proxima('q_porte', ajustado);
                  }}
                >
                  Continuar
                </button>
              </div>
            )}
          </Pergunta>
        )}

        {tela === 'q_necessidade' && (
          <Pergunta titulo="O que mais pesa hoje na sua fazenda ou empresa?">
            <Opcoes
              opcoes={NECESSIDADES.filter((n) => n.linha === 'bateria')}
              valor={pedido.necessidade}
              onChange={(v) => escolher('necessidade', v)}
            />
          </Pergunta>
        )}

        {tela === 'q_atividade' && (
          <Pergunta titulo="Qual a sua atividade?" porque="cada atividade tem uma carga que não pode parar.">
            <p className="-mt-1 text-[15px] font-semibold text-graphite/70">Pode marcar mais de uma.</p>
            <OpcoesMultiplas
              opcoes={ATIVIDADES}
              valores={pedido.atividades ?? []}
              onChange={(v) => set({ atividades: v as Pedido['atividades'] })}
            />
            <button
              type="button"
              className={btnPrincipal}
              disabled={!pedido.atividades?.length}
              onClick={() => proxima('q_atividade')}
            >
              Continuar
            </button>
          </Pergunta>
        )}

        {tela === 'q_demanda' && (
          <Pergunta
            titulo="Você paga demanda contratada na conta de luz?"
            porque="é aí que a bateria costuma se pagar. Vem escrito na conta, perto do consumo."
          >
            <Opcoes
              opcoes={[...SIM_NAO, { v: 'nao_sei', l: 'Não sei' }]}
              valor={pedido.pagaDemanda}
              colunas={3}
              onChange={(v) => escolher('pagaDemanda', v)}
            />
          </Pergunta>
        )}

        {tela === 'q_queda' && (
          <Pergunta titulo="Quando a energia cai, a produção para?" porque="define se a bateria precisa segurar carga na queda.">
            <Opcoes opcoes={SIM_NAO} valor={pedido.quedaParaProducao} colunas={2} onChange={(v) => escolher('quedaParaProducao', v)} />
          </Pergunta>
        )}

        {tela === 'q_uf' && (
          <Pergunta titulo="Em que estado fica a propriedade?" porque="frete, deslocamento da equipe e sol da região.">
            <Opcoes opcoes={[{ v: 'BA', l: 'Bahia' }]} valor={pedido.uf === 'BA' ? 'BA' : undefined} onChange={(v) => escolher('uf', v)} />
            <label className="block text-base font-bold text-graphite" htmlFor="uf-outro">
              Outro estado
            </label>
            <select
              id="uf-outro"
              value={pedido.uf && pedido.uf !== 'BA' ? pedido.uf : ''}
              onChange={(e) => e.target.value && escolher('uf', e.target.value)}
              className="min-h-[56px] w-full rounded-md border-2 border-rule bg-paper px-4 text-lg font-bold text-graphite"
            >
              <option value="">Escolha o estado</option>
              {UFS.filter((u) => u !== 'BA').map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </Pergunta>
        )}

        {tela === 'q_prazo' && (
          <Pergunta titulo="Para quando você quer isso funcionando?">
            <Opcoes opcoes={PRAZOS} valor={pedido.prazo} onChange={(v) => escolher('prazo', v)} />
          </Pergunta>
        )}

        {tela === 'q_decisor' && (
          <Pergunta titulo="Quem decide a compra?" porque="para o engenheiro saber com quem conversar.">
            <Opcoes opcoes={DECISORES} valor={pedido.decisor} onChange={(v) => escolher('decisor', v)} />
          </Pergunta>
        )}

        {tela === 'qualificado' && (
          <div className="space-y-5">
            <h3 className="font-display text-3xl leading-tight text-forest md:text-4xl">
              {linha === 'irrigacao' ? 'Atendemos a sua bomba.' : 'Dá para fazer a conta da bateria.'}
            </h3>
            <p className="text-lg leading-relaxed text-graphite">
              {linha === 'irrigacao'
                ? 'Agora os dados da bomba. A proposta sai deles: responda com cuidado. Onde não souber, toque em "Não sei".'
                : 'Agora a sua energia. Sem a conta de luz não tem proposta de bateria, então separe uma conta recente.'}
            </p>
            {preDim && (
              <p className="rounded-md bg-sand px-4 py-3 text-[17px] text-graphite">
                Pela bomba de {pedido.cv === '10_14' ? '10 a 14' : preDim.cv} cv, a conta inicial dá cerca de{' '}
                <strong>{preDim.placas} placas</strong> ({preDim.kwp.toLocaleString('pt-BR')} kWp). Sujeito à validação da
                engenharia.
              </p>
            )}
            <button type="button" className={btnPrincipal} onClick={() => (trackEvent('captacao_etapa_1', { linha }), setTela('e1'))}>
              Continuar
            </button>
          </div>
        )}

        {/* ---------------- Fora da faixa ---------------- */}
        {tela === 'fora' && (
          <div className="space-y-5">
            <h3 className="font-display text-3xl leading-tight text-forest md:text-4xl">
              Neste momento não atendemos esse tamanho de bomba.
            </h3>
            <p className="text-lg leading-relaxed text-graphite">
              A Irriga trabalha hoje com bomba de 15 cv pra cima. Se quiser, deixe o seu contato e a gente avisa quando atender
              bombas menores.
            </p>
            {contato(false)}
            <button
              type="button"
              className={btnPrincipal}
              disabled={enviando}
              onClick={() => {
                set({ avisarQuandoAtender: true });
                void enviar(false, { avisarQuandoAtender: true });
              }}
            >
              {enviando ? 'Enviando...' : 'Me avise quando atenderem'}
            </button>
          </div>
        )}

        {/* ---------------- Só pesquisando · caminho curto ---------------- */}
        {tela === 'pesquisando' && (
          <div className="space-y-5">
            <h3 className="font-display text-3xl leading-tight text-forest md:text-4xl">Pode pesquisar com calma.</h3>
            {preDim ? (
              <p className="text-lg leading-relaxed text-graphite">
                Para uma bomba de {pedido.cv === '10_14' ? '10 a 14' : preDim.cv} cv, a conta inicial dá cerca de{' '}
                <strong>{preDim.placas} placas</strong> de 615 Wp ({preDim.kwp.toLocaleString('pt-BR')} kWp). Sujeito à validação
                da engenharia.
              </p>
            ) : (
              <p className="text-lg leading-relaxed text-graphite">
                A bateria se paga quando tem demanda contratada ou quando a queda de energia para a produção. A conta de luz diz
                qual é o seu caso.
              </p>
            )}
            <p className="text-lg leading-relaxed text-graphite">
              Deixe o seu WhatsApp e a gente manda o material da Irriga. Quando quiser a proposta, é só chamar.
            </p>
            {contato(false)}
            <button type="button" className={btnPrincipal} disabled={enviando} onClick={() => void enviar(false)}>
              {enviando ? 'Enviando...' : 'Quero receber o material'}
            </button>
          </div>
        )}

        {/* ---------------- Etapa 1 · essencial ---------------- */}
        {tela === 'e1' && linha === 'irrigacao' && (
          <div className="space-y-8">
            <Pergunta titulo="Você já irriga hoje?" porque="define se é troca de fonte ou projeto novo.">
              <Opcoes opcoes={USO_HOJE} valor={pedido.usoHoje} onChange={(v) => set({ usoHoje: v as Pedido['usoHoje'] })} />
            </Pergunta>
            <Pergunta titulo="Quantas bombas iguais a essa?">
              <Opcoes
                opcoes={['1', '2', '3', '4'].map((v) => ({ v, l: v === '4' ? '4 ou mais' : v }))}
                valor={String(pedido.quantidadeBombas ?? '')}
                colunas={4}
                onChange={(v) => set({ quantidadeBombas: Number(v) })}
              />
            </Pergunta>
            <Pergunta titulo="A bomba é trifásica? Qual a tensão?" porque="escolha do inversor e do kit.">
              <Opcoes opcoes={TENSOES} valor={pedido.tensao} colunas={3} onChange={(v) => set({ tensao: v as Pedido['tensao'] })} />
            </Pergunta>
            <Pergunta
              titulo="Corrente da plaquinha do motor"
              porque="ajuste fino do tamanho das placas pela corrente real. Se não souber ler, mande só a foto."
            >
              <CampoNumero rotulo="Corrente (A)" sufixo="A" valor={pedido.correnteA} onChange={(v) => set({ correnteA: v })} />
              <FileUploadField
                label="Ou a foto da plaquinha do motor"
                pastaId={pastaId}
                value={pedido.plaquinhaFotos ?? []}
                onChange={(a) => set({ plaquinhaFotos: a })}
                max={3}
              />
            </Pergunta>
            <Pergunta
              titulo="Distância do lugar das placas até a bomba"
              porque="acima de 100 m muda o cabo e entra reator."
            >
              {!pedido.distanciaNaoSei && (
                <CampoNumero
                  rotulo="Distância"
                  sufixo="metros"
                  valor={pedido.distanciaM}
                  onChange={(v) => set({ distanciaM: v })}
                  dica="Dica: dá para medir no Google Maps, tocando e segurando no mapa."
                />
              )}
              <label className="flex min-h-[48px] items-center gap-3 text-base font-bold text-graphite">
                <input
                  type="checkbox"
                  checked={!!pedido.distanciaNaoSei}
                  onChange={(e) => set({ distanciaNaoSei: e.target.checked, distanciaM: e.target.checked ? undefined : pedido.distanciaM })}
                  className="h-6 w-6 accent-[#4a2e26]"
                />
                Não sei
              </label>
            </Pergunta>
            <Pergunta titulo="Onde ficam as placas?" porque="estrutura e custo de instalação.">
              <Opcoes
                opcoes={PLACAS_ONDE}
                valor={pedido.placasOnde}
                colunas={3}
                onChange={(v) => set({ placasOnde: v as Pedido['placasOnde'] })}
              />
            </Pergunta>
            {pedido.usoHoje === 'rede' && (
              <Pergunta titulo="Conta de luz" porque="é o custo de hoje que a proposta compara.">
                <FileUploadField
                  label="Foto ou PDF da conta inteira"
                  pastaId={pastaId}
                  value={pedido.contaFotos ?? []}
                  onChange={(a) => set({ contaFotos: a })}
                />
              </Pergunta>
            )}
            <MedidorPrecisao valor={precisao} />
            <button type="button" className={btnPrincipal} onClick={() => (trackEvent('captacao_etapa_2', { linha }), setTela('e2'))}>
              Continuar
            </button>
          </div>
        )}

        {tela === 'e1' && linha === 'bateria' && (
          <div className="space-y-8">
            <Pergunta
              titulo="Conta de luz"
              porque="sem a conta não tem proposta de bateria. Uma conta recente de cada unidade já traz o histórico de 12 meses."
            >
              <FileUploadField
                label="Foto ou PDF da conta inteira"
                pastaId={pastaId}
                value={pedido.contaFotos ?? []}
                onChange={(a) => set({ contaFotos: a })}
              />
            </Pergunta>
            {pedido.pagaDemanda === 'sim' && (
              <Pergunta titulo="Quanto de demanda você paga?" porque="viabilidade da bateria.">
                <CampoNumero rotulo="Demanda contratada" sufixo="kW" valor={pedido.demandaKw} onChange={(v) => set({ demandaKw: v })} />
              </Pergunta>
            )}
            <Pergunta titulo="O que não pode parar?" porque="é a carga que a bateria precisa segurar.">
              <OpcoesMultiplas opcoes={NAO_PODE_PARAR} valores={pedido.naoPodeParar ?? []} onChange={(v) => set({ naoPodeParar: v })} />
            </Pergunta>
            {pedido.quedaParaProducao === 'sim' && (
              <Pergunta titulo="A energia cai com que frequência?">
                <Opcoes opcoes={QUEDAS} valor={pedido.quedas} onChange={(v) => set({ quedas: v as Pedido['quedas'] })} />
              </Pergunta>
            )}
            <MedidorPrecisao valor={precisao} />
            <button type="button" className={btnPrincipal} onClick={() => (trackEvent('captacao_etapa_2', { linha }), setTela('e2'))}>
              Continuar
            </button>
          </div>
        )}

        {/* ---------------- Etapa 2 · melhora a proposta (opcional) ---------------- */}
        {tela === 'e2' && (
          <div className="space-y-8">
            <div className="space-y-2">
              <h3 className="font-display text-3xl leading-tight text-forest">Melhora a sua proposta</h3>
              <p className="text-lg text-graphite">Tudo aqui é opcional. Se tiver pressa, pule para o fim.</p>
              <button type="button" className={btnLink} onClick={() => (trackEvent('captacao_etapa_3', { linha, pulou: true }), setTela('e3'))}>
                Pular esta etapa
              </button>
            </div>
            {linha === 'irrigacao' ? (
              <>
                <CampoNumero
                  rotulo="Quantas horas por dia a bomba trabalha?"
                  sufixo="h"
                  valor={pedido.horasDia}
                  onChange={(v) => set({ horasDia: v })}
                />
                <Pergunta titulo="Precisa irrigar à noite?">
                  <Opcoes
                    opcoes={[...SIM_NAO, { v: 'as_vezes', l: 'Às vezes' }]}
                    valor={pedido.irrigaNoite}
                    colunas={3}
                    onChange={(v) => set({ irrigaNoite: v as Pedido['irrigaNoite'] })}
                  />
                </Pergunta>
                <CampoTexto rotulo="O que você irriga?" valor={pedido.cultura} onChange={(v) => set({ cultura: v })} />
                <CampoNumero rotulo="Área irrigada" sufixo="hectares" valor={pedido.areaHa} onChange={(v) => set({ areaHa: v })} />
                <Pergunta titulo="Tem internet no local da bomba?" porque="o monitoramento à distância só funciona com internet.">
                  <Opcoes
                    opcoes={[...SIM_NAO, { v: 'fraco', l: 'Sinal fraco' }]}
                    valor={pedido.internet}
                    colunas={3}
                    onChange={(v) => set({ internet: v as Pedido['internet'] })}
                  />
                </Pergunta>
              </>
            ) : (
              <>
                <CampoNumero rotulo="Tem gerador a diesel? De quantos kVA?" sufixo="kVA" valor={pedido.geradorKva} onChange={(v) => set({ geradorKva: v })} />
                <CampoNumero rotulo="Já tem energia solar? Quantos kWp?" sufixo="kWp" valor={pedido.temSolarKwp} onChange={(v) => set({ temSolarKwp: v })} />
              </>
            )}
            <Pergunta titulo="Quantas contas de luz existem na propriedade?" porque="várias contas pedem estudo de unificação.">
              <Opcoes
                opcoes={['1', '2', '3', '4+'].map((v) => ({ v, l: v === '4+' ? '4 ou mais' : v }))}
                valor={pedido.contasNaPropriedade}
                colunas={4}
                onChange={(v) => set({ contasNaPropriedade: v as Pedido['contasNaPropriedade'] })}
              />
            </Pergunta>
            <div className="space-y-1.5">
              <label htmlFor="descricao" className="block text-base font-bold text-graphite">
                Conte com suas palavras o que acontece
              </label>
              <textarea
                id="descricao"
                rows={4}
                maxLength={1000}
                value={pedido.descricao ?? ''}
                onChange={(e) => set({ descricao: e.target.value })}
                className="w-full rounded-md border-2 border-rule bg-paper px-4 py-3 text-lg text-graphite focus:border-forest focus:outline-none"
              />
            </div>
            <button type="button" className={btnPrincipal} onClick={() => (trackEvent('captacao_etapa_3', { linha }), setTela('e3'))}>
              Continuar
            </button>
          </div>
        )}

        {/* ---------------- Etapa 3 · decisão e contato ---------------- */}
        {tela === 'e3' && (
          <div className="space-y-8">
            {linha === 'irrigacao' && (
              <>
                <div className="overflow-hidden rounded-lg border-2 border-forest">
                  <div className="grid gap-0 sm:grid-cols-[180px_1fr]">
                    <div className="relative h-48 sm:h-auto">
                      <Image
                        src="/assets/visuals/irrigabox-quadro-campo.webp"
                        alt="Imagem conceitual da IrrigaBox, o quadro da Irriga"
                        fill
                        sizes="180px"
                        className="object-cover"
                      />
                    </div>
                    <div className="space-y-3 p-5">
                      <p className="flex items-center gap-2 text-lg font-extrabold text-forest">
                        <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded bg-cta text-graphite">✓</span>
                        IrrigaBox incluída
                      </p>
                      <p className="text-[16px] leading-relaxed text-graphite">
                        O primeiro quadro casinha do Brasil. Proteção, comando e montagem elétrica num quadro só. A obra é entregue
                        sem alvenaria.
                      </p>
                      <div className="flex gap-6">
                        <p>
                          <span className="font-display text-4xl text-forest">18 meses</span>
                          <span className="block text-sm font-bold text-graphite/70">de garantia no serviço com IrrigaBox</span>
                        </p>
                        <p>
                          <span className="font-display text-4xl text-graphite/50">2 meses</span>
                          <span className="block text-sm font-bold text-graphite/70">sem IrrigaBox</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <Pergunta titulo="Quer acompanhar a bomba pelo celular?" porque="monitoramento à distância é opcional. Precisa de internet no local.">
                  <Opcoes
                    opcoes={MONITORAMENTO}
                    valor={pedido.monitoramento ?? 'ver_as_duas'}
                    onChange={(v) => set({ monitoramento: v as Pedido['monitoramento'] })}
                  />
                </Pergunta>
                <Pergunta titulo="A irrigação não pode parar nem um dia?" porque="inversor de reserva, pronto para trocar.">
                  <Opcoes
                    opcoes={[
                      { v: 'nao', l: 'Não incluir reserva' },
                      { v: 'sim', l: 'Incluir inversor de reserva' },
                    ]}
                    valor={pedido.reserva ?? 'nao'}
                    colunas={2}
                    onChange={(v) => set({ reserva: v as Pedido['reserva'] })}
                  />
                </Pergunta>
              </>
            )}
            <Pergunta titulo="O que pesa mais na sua decisão?" porque="define qual opção abre a sua proposta.">
              <Opcoes opcoes={PESO_DECISAO} valor={pedido.pesoDecisao} onChange={(v) => set({ pesoDecisao: v })} />
            </Pergunta>
            <Pergunta titulo="Como você pretende investir?">
              <Opcoes opcoes={PAGAMENTO} valor={pedido.pagamento} onChange={(v) => set({ pagamento: v })} />
              {pedido.pagamento && ['banco', 'consorcio', 'fundo', 'cartao'].includes(pedido.pagamento) && (
                <p className="text-sm text-graphite/70">Sujeito à aprovação do agente financeiro.</p>
              )}
            </Pergunta>
            <Pergunta titulo="Já recebeu outra proposta?">
              <Opcoes opcoes={SIM_NAO} valor={pedido.outraProposta} colunas={2} onChange={(v) => set({ outraProposta: v as Pedido['outraProposta'] })} />
            </Pergunta>
            <CampoTexto rotulo="Quem indicou a Irriga? (opcional)" valor={pedido.indicacao} onChange={(v) => set({ indicacao: v })} />

            <div className="space-y-4 border-t-2 border-rule pt-6">
              <h3 className="font-display text-3xl leading-tight text-forest">Seus dados</h3>
              {contato(true)}
            </div>

            <div className="rounded-lg bg-forest p-5 text-paper">
              <p className="text-sm font-bold text-cta">Seu pedido</p>
              <p className="mt-1 text-lg font-bold leading-snug">{resumoPedido(pedido)}.</p>
            </div>

            <div className="flex items-center gap-4 rounded-lg bg-sand p-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full">
                <Image src="/assets/team/marcus-bonassi.webp" alt="Marcus Bonassi" fill sizes="64px" className="object-cover object-top" />
              </div>
              <p className="text-[15px] leading-snug text-graphite">
                Quem lê o seu pedido é o <strong>Marcus Bonassi</strong>, engenheiro eletricista. Obra recente: Alfredo, 2 bombas de
                25 cv, em pleno funcionamento.
              </p>
            </div>

            {erro && (
              <p role="alert" className="text-base font-semibold text-[#b3261e]">
                {erro}
              </p>
            )}
            <button type="button" className={btnPrincipal} disabled={enviando} onClick={() => void enviar(true)}>
              {enviando ? 'Enviando...' : 'Enviar meu pedido'}
            </button>
          </div>
        )}

        {/* ---------------- Resultado ---------------- */}
        {tela === 'resultado' && resultado && <Resultado pedido={pedido} numero={resultado.numero} triagem={resultado.triagem} irPara={setTela} />}

        {podeVoltar && mostraProgresso && (
          <div className="mt-6 border-t border-rule pt-4">
            <button type="button" onClick={anterior} className={btnLink}>
              ‹ Voltar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Resultado({
  pedido,
  numero,
  triagem,
  irPara,
}: {
  pedido: Pedido;
  numero: string;
  triagem: Triagem;
  irPara: (t: Tela) => void;
}) {
  const wa = whatsappLinkWith(mensagemWhatsapp(pedido, numero));
  const titulo: Record<Triagem['resposta'], string> = {
    proposta: 'Atendemos. Sua proposta já está em preparo.',
    falta_dado: 'Atendemos, mas falta um dado.',
    engenheiro: 'O engenheiro vai olhar o seu caso.',
    nao_atende: 'Pronto. A gente avisa quando atender.',
    caminho_curto: 'Pronto. O material vai pelo WhatsApp.',
  };
  const pre = triagem.preDimensionamento;

  return (
    <div className="space-y-6">
      <p className="text-sm font-bold text-graphite/70">Pedido {numero}</p>
      <h3 className="font-display text-3xl leading-tight text-forest md:text-[44px]">{titulo[triagem.resposta]}</h3>

      {triagem.resposta === 'proposta' && (
        <ol className="space-y-3 text-lg text-graphite">
          {[
            'Toque no botão abaixo e mande o seu pedido no WhatsApp do engenheiro.',
            `O engenheiro monta a proposta em até ${PRAZO_PROPOSTA_DIAS_UTEIS} dias úteis, com duas opções lado a lado.`,
            'A proposta chega no seu WhatsApp e o engenheiro conversa com você.',
          ].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="font-display text-3xl leading-none text-forest">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      )}

      {triagem.resposta === 'engenheiro' && (
        <div className="space-y-2 text-lg text-graphite">
          {triagem.motivos.slice(0, 2).map((m) => (
            <p key={m}>{m}</p>
          ))}
          <p>Ele chama você no WhatsApp em até {PRAZO_PROPOSTA_DIAS_UTEIS} dias úteis.</p>
        </div>
      )}

      {triagem.resposta === 'falta_dado' && (
        <div className="space-y-3">
          <p className="text-lg text-graphite">Para a proposta sair, falta:</p>
          <ul className="space-y-2">
            {triagem.faltando.map((f) => (
              <li key={f} className="flex gap-3 rounded-md bg-sand px-4 py-3 text-[17px] font-bold text-graphite">
                <span aria-hidden className="text-forest">•</span>
                {f}
              </li>
            ))}
          </ul>
          <p className="text-lg text-graphite">Pode completar agora ou mandar depois pelo WhatsApp, junto com o número do pedido.</p>
          <button type="button" className={btnSecundario} onClick={() => irPara('e1')}>
            Completar agora
          </button>
        </div>
      )}

      {triagem.resposta === 'nao_atende' && (
        <p className="text-lg text-graphite">Guardamos o seu contato. Obrigado pela confiança na Irriga.</p>
      )}

      {pre && triagem.resposta !== 'nao_atende' && (
        <div className="rounded-lg border-2 border-rule p-5">
          <p className="text-base font-bold text-graphite/70">Pré-dimensionamento</p>
          <p className="mt-1 text-lg text-graphite">
            {pre.quantidade > 1 ? `Por bomba de ${pre.cv} cv` : `Bomba de ${pre.cv} cv`}:{' '}
            <strong className="font-display text-3xl font-normal text-forest">{pre.placas} placas</strong> de 615 Wp, cerca de{' '}
            {pre.kwp.toLocaleString('pt-BR')} kWp.
          </p>
          <p className="mt-1 text-sm text-graphite/65">Sujeito à validação da engenharia.</p>
        </div>
      )}

      {triagem.resposta !== 'nao_atende' && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('whatsapp_click', { origem: 'captacao_resultado', resposta: triagem.resposta })}
          className={cn(btnPrincipal, 'sm:w-full')}
        >
          Chame o Engenheiro!
        </a>
      )}
      {triagem.resposta !== 'nao_atende' && (
        <p className="text-sm text-graphite/65">Abre o seu WhatsApp com o pedido {numero} já escrito. É só enviar.</p>
      )}
    </div>
  );
}
