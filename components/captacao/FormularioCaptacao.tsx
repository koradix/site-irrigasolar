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
  DORES,
  MESES,
  MONITORAMENTO,
  NAO_PODE_PARAR,
  NECESSIDADES,
  PAGAMENTO,
  PESO_DECISAO,
  PLACAS_ONDE,
  PRAZOS,
  QUEDAS,
  TENSOES,
  TRAFOS,
  UFS,
  USO_HOJE,
  USOS_MOTOR,
  type CvOpcao,
  type Motor,
  type Relogio,
  type Linha,
  type Pedido,
} from '@/lib/captacao/tipos';
import {
  PRAZO_PROPOSTA_DIAS_UTEIS,
  bombas,
  linhaDe,
  preDimensionar as preDimensionarCv,
  mensagemWhatsapp,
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
  | 'q_necessidade'
  | 'q_dor'
  | 'q_motores'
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

/** Ordem do começo: o motivo vem primeiro e decide o resto (15/12/2026). */
function sequencia(p: Pedido): Tela[] {
  const linha = linhaDe(p);
  return [
    'q_necessidade',
    ...(p.necessidade && p.necessidade !== 'irrigar' ? (['q_dor'] as Tela[]) : []),
    'q_atividade',
    'q_motores',
    ...(linha === 'bateria' ? (['q_demanda'] as Tela[]) : []),
    ...(linha === 'bateria' && p.necessidade !== 'energia_cai' ? (['q_queda'] as Tela[]) : []),
    'q_uf',
    'q_prazo',
    'q_decisor',
  ];
}

const CV_ROTULO: Record<CvOpcao, string> = {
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
  nao_sei: 'Não sei',
};
const CV_BOTOES = CV_OPCOES.map((v) => ({ v, l: CV_ROTULO[v] }));

/** O motivo do anúncio vem primeiro; os outros continuam à mão. */
export function ordenarNecessidades(pagina: Linha) {
  const lista = [...NECESSIDADES];
  return pagina === 'irrigacao' ? lista : [...lista.filter((n) => n.linha === 'bateria'), ...lista.filter((n) => n.linha !== 'bateria')];
}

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
  /** Página de onde o produtor veio; decide a ordem dos motivos e o uso sugerido do primeiro motor. */
  pagina: Linha;
  /** Resposta dada na abertura da página (tamanho da bomba ou necessidade). */
  inicial?: Partial<Pedido>;
}

export function FormularioCaptacao({ pagina, inicial }: Props) {
  const chaveRascunho = `irrigasolar-captacao-${pagina}`;
  // Padrões já marcados (arquitetura da escolha): quem não mexe recebe o caminho recomendado.
  const [pedido, setPedido] = useState<Pedido>(() => ({
    atividades: [],
    motores: [{ uso: (inicial?.necessidade ?? (pagina === 'irrigacao' ? 'irrigar' : undefined)) === 'irrigar' ? 'irrigacao' : undefined }],
    monitoramento: 'ver_as_duas',
    reserva: 'nao',
    ...inicial,
  }));
  const linha: Linha = linhaDe(pedido) ?? pagina;
  const seq = sequencia(pedido);
  const [tela, setTela] = useState<Tela>(() => (inicial?.necessidade ? sequencia(inicial as Pedido)[1] : 'q_necessidade'));
  const [pastaId] = useState(gerarId);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [errosContato, setErrosContato] = useState<Record<string, string>>({});
  const [resultado, setResultado] = useState<{ numero: string; triagem: Triagem } | null>(null);
  const topo = useRef<HTMLDivElement>(null);
  const primeiraTela = useRef(true);

  // Rascunho salvo no aparelho e origem do anúncio.
  useEffect(() => {
    trackEvent('captacao_inicio', { pagina });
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
    setPedido((p) => ({
      ...salvo,
      ...p,
      origem,
      atividades: p.atividades?.length ? p.atividades : salvo.atividades ?? [],
      motores: salvo.motores?.some((m) => m.cv) ? salvo.motores : p.motores,
    }));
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
    const ordem = sequencia(p);
    if (atual === 'q_motores' && qualificar(p) === 'fora') {
      trackEvent('captacao_qualificacao', { linha: linhaDe(p), resultado: 'fora' });
      return setTela('fora');
    }
    if (atual === 'q_prazo' && p.prazo === 'pesquisando') {
      trackEvent('captacao_qualificacao', { linha: linhaDe(p), resultado: 'pesquisando' });
      return setTela('pesquisando');
    }
    const i = ordem.indexOf(atual);
    if (i >= 0 && i < ordem.length - 1) return setTela(ordem[i + 1]);
    if (atual === 'q_decisor') {
      trackEvent('captacao_qualificacao', { linha: linhaDe(p), resultado: qualificar(p) });
      return setTela('qualificado');
    }
  }

  function anterior() {
    const ordem: Tela[] = [...seq, 'qualificado', 'e1', 'e2', 'e3'];
    if (tela === 'fora') return setTela('q_motores');
    if (tela === 'pesquisando') return setTela('q_prazo');
    const i = ordem.indexOf(tela);
    if (i > 0) setTela(ordem[i - 1] === 'qualificado' ? 'q_decisor' : ordem[i - 1]);
  }

  function setMotor(i: number, patch: Partial<Motor>) {
    setPedido((p) => {
      const motores = [...(p.motores ?? [])];
      motores[i] = { ...motores[i], ...patch };
      return { ...p, motores };
    });
  }

  function setQuantosMotores(n: number) {
    setPedido((p) => {
      const atual = p.motores ?? [];
      const sugestao = p.necessidade === 'irrigar' ? ('irrigacao' as const) : undefined;
      const motores = Array.from({ length: n }, (_, i) => atual[i] ?? { uso: sugestao });
      return { ...p, motores };
    });
  }

  const motoresOk = (pedido.motores ?? []).length > 0 && (pedido.motores ?? []).every(
    (m) => m.uso && m.cv && (m.cv !== 'outro' || (m.cvOutro ?? 0) > 0),
  );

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
      v = 20 + (pedido.contaFotos?.length ? 50 : 0) + (pedido.relogios?.some((r) => r.trafo) ? 15 : 0) + (pedido.naoPodeParar?.length ? 15 : 0);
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
  const temRede = linha === 'bateria' || pedido.usoHoje === 'rede';
  /** Sempre tem pelo menos um relógio na tela; o produtor só aumenta se tiver mais. */
  const relogiosLista: Relogio[] = pedido.relogios?.length ? pedido.relogios : [{}];

  function gravarRelogios(p: Pedido, relogios: Relogio[]): Pedido {
    return {
      ...p,
      relogios,
      contasNaPropriedade: (relogios.length >= 4 ? '4+' : String(relogios.length)) as Pedido['contasNaPropriedade'],
      // A triagem olha o conjunto: todas as contas anexadas e se alguma vem pelo WhatsApp.
      contaFotos: relogios.flatMap((r) => r.contaFotos ?? []),
      contaPorWhatsapp: relogios.some((r) => r.contaPorWhatsapp),
    };
  }

  function setQuantosRelogios(n: number) {
    setPedido((p) => {
      const atual = p.relogios?.length ? p.relogios : [{}];
      return gravarRelogios(p, Array.from({ length: n }, (_, i) => atual[i] ?? {}));
    });
  }

  function setRelogio(i: number, patch: Partial<Relogio>) {
    setPedido((p) => {
      const relogios = [...(p.relogios?.length ? p.relogios : [{}])];
      relogios[i] = { ...relogios[i], ...patch };
      return gravarRelogios(p, relogios);
    });
  }

  const contaResolvida = (r: Relogio) => (r.contaFotos?.length ?? 0) > 0 || !!r.contaPorWhatsapp;
  const relogiosOk = !temRede || relogiosLista.every(contaResolvida);

  /** Conta de luz, relógio por relógio: transformador e a conta anexada, ou o aviso de que vai pelo WhatsApp. */
  const blocoRelogios = (
    <Pergunta
      titulo="Conta de luz"
      porque={
        linha === 'bateria'
          ? 'sem a conta não tem proposta de bateria. Uma conta recente de cada relógio já traz o histórico de 12 meses.'
          : 'é o custo de hoje que a proposta compara.'
      }
    >
      <p className="text-base font-bold text-graphite">Quantos relógios de energia tem na propriedade?</p>
      <Opcoes
        opcoes={['1', '2', '3', '4'].map((v) => ({ v, l: v === '4' ? '4 ou mais' : v }))}
        valor={String(Math.min(relogiosLista.length, 4))}
        colunas={4}
        onChange={(v) => setQuantosRelogios(Number(v))}
      />
      <div className="space-y-4 pt-2">
        {relogiosLista.map((r, i) => (
          <div key={i} className="space-y-4 rounded-lg border-2 border-rule bg-sand p-4">
            {relogiosLista.length > 1 && (
              <>
                <p className="font-display text-2xl text-forest">Relógio {i + 1}</p>
                <CampoTexto
                  rotulo="O que ele alimenta? (opcional)"
                  placeholder="Ex.: bomba de captação"
                  valor={r.descricao}
                  onChange={(v) => setRelogio(i, { descricao: v.slice(0, 120) })}
                />
              </>
            )}
            <div className="space-y-2">
              <p className="text-base font-bold text-graphite">Transformador (kVA)</p>
              <Opcoes opcoes={TRAFOS} valor={r.trafo} colunas={4} onChange={(v) => setRelogio(i, { trafo: v })} />
              {r.trafo === 'outro' && (
                <CampoNumero rotulo="Quantos kVA?" sufixo="kVA" valor={r.trafoOutro} onChange={(v) => setRelogio(i, { trafoOutro: v })} />
              )}
            </div>
            <div className="space-y-2">
              {!r.contaPorWhatsapp && (
                <FileUploadField
                  label="Foto ou PDF da conta inteira"
                  pastaId={pastaId}
                  value={r.contaFotos ?? []}
                  onChange={(a) => setRelogio(i, { contaFotos: a })}
                  max={3}
                />
              )}
              {!(r.contaFotos?.length ?? 0) && (
                <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-base font-bold text-graphite">
                  <input
                    type="checkbox"
                    checked={!!r.contaPorWhatsapp}
                    onChange={(e) => setRelogio(i, { contaPorWhatsapp: e.target.checked })}
                    className="h-6 w-6 shrink-0 accent-[#4a2e26]"
                  />
                  Vou mandar a conta pelo WhatsApp
                </label>
              )}
            </div>
          </div>
        ))}
        {relogiosLista.length >= 4 && (
          <button type="button" className={btnSecundario} onClick={() => setQuantosRelogios(relogiosLista.length + 1)}>
            + Adicionar outro relógio
          </button>
        )}
      </div>
    </Pergunta>
  );

  const podeVoltar = tela !== 'q_necessidade' && tela !== 'resultado';
  const perguntaN = seq.indexOf(tela);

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

  const preDim = linha === 'irrigacao' ? bombas(pedido).filter((b) => b.cv >= 15).map((b) => ({ cv: b.cv, ...preDimensionarCv(b.cv) })) : [];
  const textoPreDim = preDim.length
    ? preDim.map((b) => `bomba de ${b.cv} cv: cerca de ${b.placas} placas (${b.kwp.toLocaleString('pt-BR')} kWp)`).join('; ')
    : '';

  return (
    <div ref={topo} tabIndex={-1} className="scroll-mt-4 space-y-6 outline-none">
      {mostraProgresso && (
        <Progresso
          etapas={etapasRotulos}
          atual={etapaAtual}
          detalhe={perguntaN >= 0 ? `pergunta ${perguntaN + 1} de ${seq.length}` : undefined}
        />
      )}

      <div className="rounded-lg border-2 border-rule bg-paper p-5 shadow-card md:p-8">
        {/* ---------------- Etapa 0 · qualificação ---------------- */}
        {tela === 'q_necessidade' && (
          <Pergunta titulo="Por que você procurou a Irriga?">
            <Opcoes
              opcoes={ordenarNecessidades(pagina)}
              valor={pedido.necessidade}
              onChange={(v) => {
                const usoSugerido = v === 'irrigar' ? ('irrigacao' as const) : undefined;
                const novo: Pedido = {
                  ...pedido,
                  necessidade: v as Pedido['necessidade'],
                  dor: [],
                  // Sugestão de uso só onde o produtor ainda não escolheu nada.
                  motores: (pedido.motores ?? []).map((m) => (m.cv ? m : { ...m, uso: usoSugerido })),
                };
                setPedido(novo);
                window.setTimeout(() => proxima('q_necessidade', novo), 160);
              }}
            />
          </Pergunta>
        )}

        {tela === 'q_dor' && pedido.necessidade && pedido.necessidade !== 'irrigar' && (
          <Pergunta titulo={DORES[pedido.necessidade].titulo} porque="a proposta começa respondendo a essa dor.">
            <p className="-mt-1 text-[15px] font-semibold text-graphite/70">Pode marcar mais de uma.</p>
            <OpcoesMultiplas
              opcoes={DORES[pedido.necessidade].opcoes}
              valores={pedido.dor ?? []}
              onChange={(v) =>
                set({
                  dor: v,
                  ...(pedido.necessidade === 'energia_cai'
                    ? { quedaParaProducao: v.length ? ('sim' as const) : undefined, naoPodeParar: v }
                    : {}),
                })
              }
            />
            <CampoTexto
              rotulo="Quer contar com suas palavras? (opcional)"
              valor={pedido.dorTexto}
              onChange={(v) => set({ dorTexto: v.slice(0, 300) })}
            />
            <button type="button" className={btnPrincipal} disabled={!pedido.dor?.length} onClick={() => proxima('q_dor')}>
              Continuar
            </button>
          </Pergunta>
        )}

        {tela === 'q_motores' && (
          <Pergunta
            titulo={linha === 'irrigacao' ? 'Quantas bombas ou motores você quer ligar?' : 'Quantos motores grandes tem na propriedade?'}
            porque={
              linha === 'irrigacao'
                ? 'cada bomba recebe o seu conjunto solar, e cada uma pode ter uma potência.'
                : 'mostra a carga que não pode parar e os picos de partida.'
            }
          >
            <Opcoes
              opcoes={['1', '2', '3', '4'].map((v) => ({ v, l: v === '4' ? '4 ou mais' : v }))}
              valor={String(Math.min(pedido.motores?.length ?? 0, 4) || '')}
              colunas={4}
              onChange={(v) => setQuantosMotores(Number(v))}
            />
            <div className="space-y-4 pt-2">
              {(pedido.motores ?? []).map((m, i) => (
                <div key={i} className="space-y-4 rounded-lg border-2 border-rule bg-sand p-4">
                  <p className="font-display text-2xl text-forest">Motor {i + 1}</p>
                  <div className="space-y-2">
                    <p className="text-base font-bold text-graphite">Para que serve?</p>
                    <Opcoes opcoes={USOS_MOTOR} valor={m.uso} colunas={2} onChange={(v) => setMotor(i, { uso: v as Motor['uso'] })} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-base font-bold text-graphite">Potência (cv)</p>
                    <Opcoes opcoes={CV_BOTOES} valor={m.cv} colunas={4} onChange={(v) => setMotor(i, { cv: v as CvOpcao })} />
                    <p className="text-sm text-graphite/65">Está na plaquinha do motor. Se não souber, toque em &quot;Não sei&quot;.</p>
                    {m.cv === 'outro' && (
                      <CampoNumero rotulo="Quantos cv?" sufixo="cv" valor={m.cvOutro} onChange={(v) => setMotor(i, { cvOutro: v })} />
                    )}
                  </div>
                </div>
              ))}
              {(pedido.motores?.length ?? 0) >= 4 && (
                <button type="button" className={btnSecundario} onClick={() => setQuantosMotores((pedido.motores?.length ?? 0) + 1)}>
                  + Adicionar outro motor
                </button>
              )}
            </div>
            <button type="button" className={btnPrincipal} disabled={!motoresOk} onClick={() => proxima('q_motores')}>
              Continuar
            </button>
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
              {linha === 'irrigacao' ? (bombas(pedido).length > 1 ? 'Atendemos as suas bombas.' : 'Atendemos a sua bomba.') : 'Dá para fazer a conta da bateria.'}
            </h3>
            <p className="text-lg leading-relaxed text-graphite">
              {linha === 'irrigacao'
                ? 'Agora os dados da bomba. A proposta sai deles: responda com cuidado. Onde não souber, toque em "Não sei".'
                : 'Agora a sua energia. Sem a conta de luz não tem proposta de bateria, então separe uma conta recente.'}
            </p>
            {preDim.length > 0 && (
              <p className="rounded-md bg-sand px-4 py-3 text-[17px] text-graphite">
                Conta inicial, {textoPreDim}. Sujeito à validação da engenharia.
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
            {preDim.length > 0 ? (
              <p className="text-lg leading-relaxed text-graphite">
                Conta inicial, {textoPreDim}, com placas de 615 Wp. Sujeito à validação da engenharia.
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
            <Pergunta titulo={bombas(pedido).length > 1 ? "As bombas são trifásicas? Qual a tensão?" : "A bomba é trifásica? Qual a tensão?"} porque="escolha do inversor e do kit.">
              <Opcoes opcoes={TENSOES} valor={pedido.tensao} colunas={3} onChange={(v) => set({ tensao: v as Pedido['tensao'] })} />
            </Pergunta>
            <Pergunta
              titulo={bombas(pedido).length > 1 ? "Corrente da plaquinha da maior bomba" : "Corrente da plaquinha do motor"}
              porque="ajuste fino do tamanho das placas pela corrente real. Se não souber ler, mande só a foto."
            >
              <CampoNumero rotulo="Corrente (A)" sufixo="A" valor={pedido.correnteA} onChange={(v) => set({ correnteA: v })} />
              <FileUploadField
                label="Ou a foto da plaquinha (uma de cada motor)"
                pastaId={pastaId}
                value={pedido.plaquinhaFotos ?? []}
                onChange={(a) => set({ plaquinhaFotos: a })}
                max={5}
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
            {pedido.usoHoje === 'rede' && blocoRelogios}
            <MedidorPrecisao valor={precisao} />
            {!relogiosOk && (
              <p className="text-base font-semibold text-graphite">
                Falta a conta de luz: anexe a foto ou marque &quot;Vou mandar a conta pelo WhatsApp&quot;.
              </p>
            )}
            <button
              type="button"
              className={btnPrincipal}
              disabled={!relogiosOk}
              onClick={() => (trackEvent('captacao_etapa_2', { linha }), setTela('e2'))}
            >
              Continuar
            </button>
          </div>
        )}

        {tela === 'e1' && linha === 'bateria' && (
          <div className="space-y-8">
            {blocoRelogios}
            {pedido.necessidade !== 'energia_cai' && (
              <Pergunta titulo="O que não pode parar?" porque="é a carga que a bateria precisa segurar.">
                <OpcoesMultiplas opcoes={NAO_PODE_PARAR} valores={pedido.naoPodeParar ?? []} onChange={(v) => set({ naoPodeParar: v })} />
              </Pergunta>
            )}
            {pedido.quedaParaProducao === 'sim' && (
              <Pergunta titulo="A energia cai com que frequência?">
                <Opcoes opcoes={QUEDAS} valor={pedido.quedas} onChange={(v) => set({ quedas: v as Pedido['quedas'] })} />
              </Pergunta>
            )}
            <MedidorPrecisao valor={precisao} />
            {!relogiosOk && (
              <p className="text-base font-semibold text-graphite">
                Falta a conta de luz: anexe a foto ou marque &quot;Vou mandar a conta pelo WhatsApp&quot;.
              </p>
            )}
            <button
              type="button"
              className={btnPrincipal}
              disabled={!relogiosOk}
              onClick={() => (trackEvent('captacao_etapa_2', { linha }), setTela('e2'))}
            >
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
                <Pergunta titulo="Quantas horas por dia a bomba trabalha?" porque="acima de 9 horas o sol sozinho não cobre.">
                  <CampoNumero rotulo="Horas por dia" sufixo="h" valor={pedido.horasDia} onChange={(v) => set({ horasDia: v })} />
                </Pergunta>
                <Pergunta titulo="Em quais meses do ano você irriga?" porque="o sol e o uso mudam ao longo do ano. Toque nos meses.">
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {MESES.map((nome, i) => {
                      const mes = i + 1;
                      const ativo = pedido.mesesIrriga?.includes(mes) ?? false;
                      return (
                        <button
                          key={nome}
                          type="button"
                          aria-pressed={ativo}
                          onClick={() => {
                            const atual = pedido.mesesIrriga ?? [];
                            set({ mesesIrriga: ativo ? atual.filter((m) => m !== mes) : [...atual, mes].sort((a, b) => a - b) });
                          }}
                          className={cn(
                            'min-h-[52px] rounded-md border-2 text-[16px] font-bold transition-colors',
                            ativo ? 'border-forest bg-forest text-paper' : 'border-rule bg-paper text-graphite hover:border-forest',
                          )}
                        >
                          {nome}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className={btnLink}
                    onClick={() => set({ mesesIrriga: pedido.mesesIrriga?.length === 12 ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] })}
                  >
                    {pedido.mesesIrriga?.length === 12 ? 'Limpar' : 'O ano todo'}
                  </button>
                </Pergunta>
                <Pergunta titulo="Precisa irrigar à noite?">
                  <Opcoes
                    opcoes={[...SIM_NAO, { v: 'as_vezes', l: 'Às vezes' }]}
                    valor={pedido.irrigaNoite}
                    colunas={3}
                    onChange={(v) => set({ irrigaNoite: v as Pedido['irrigaNoite'] })}
                  />
                </Pergunta>
                <Pergunta titulo="O que você irriga e em quanta área?">
                  <CampoTexto rotulo="Cultura" valor={pedido.cultura} onChange={(v) => set({ cultura: v })} />
                  <CampoNumero rotulo="Área irrigada" sufixo="hectares" valor={pedido.areaHa} onChange={(v) => set({ areaHa: v })} />
                </Pergunta>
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
                <Pergunta titulo="Tem gerador a diesel?" porque="é o custo que a bateria pode substituir.">
                  <CampoNumero rotulo="Potência do gerador" sufixo="kVA" valor={pedido.geradorKva} onChange={(v) => set({ geradorKva: v })} />
                </Pergunta>
                <Pergunta titulo="Já tem energia solar?" porque="a bateria carrega com o sol e muda o tamanho da usina.">
                  <CampoNumero rotulo="Potência da usina" sufixo="kWp" valor={pedido.temSolarKwp} onChange={(v) => set({ temSolarKwp: v })} />
                </Pergunta>
              </>
            )}
            <div className="space-y-3">
              <label htmlFor="descricao" className="block text-xl font-extrabold leading-snug text-graphite md:text-2xl">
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

      {pre && pre.length > 0 && triagem.resposta !== 'nao_atende' && (
        <div className="rounded-lg border-2 border-rule p-5">
          <p className="text-base font-bold text-graphite/70">Pré-dimensionamento</p>
          <ul className="mt-2 space-y-2">
            {pre.map((b, i) => (
              <li key={i} className="text-lg text-graphite">
                Bomba de {b.cv} cv:{' '}
                <strong className="font-display text-3xl font-normal text-forest">{b.placas} placas</strong> de 615 Wp, cerca de{' '}
                {b.kwp.toLocaleString('pt-BR')} kWp.
              </li>
            ))}
          </ul>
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
