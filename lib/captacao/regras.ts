import { NECESSIDADES, TIPOS_CONTA, type CvOpcao, type Linha, type Motor, type Pedido } from './tipos';

/**
 * Regras do fluxo de captação (validadas em 15/12/2026). Funções puras: rodam
 * igual no navegador (resposta na hora) e no servidor (o que grava no banco).
 * Nunca calculam preço, economia, retorno ou horas de operação.
 */

export const PRAZO_PROPOSTA_DIAS_UTEIS = 2;
const MODULO_WP = 615;
const FATOR = 2;
const MULTIPLO = 14;
const DISTANCIA_REATOR_M = 100;
const HORAS_SOL_MAX = 9;

const CORTE_CV = 15;

/** Diesel que vai para bomba é caso de bomba solar; o resto é bateria. */
export function linhaDe(p: Pedido): Linha | undefined {
  if (p.necessidade === 'diesel' && p.dor?.includes('bomba_diesel')) return 'irrigacao';
  return NECESSIDADES.find((n) => n.v === p.necessidade)?.linha;
}

export function cvNumero(cv?: CvOpcao, cvOutro?: number): number | undefined {
  if (!cv || cv === 'nao_sei') return undefined;
  if (cv === 'outro') return cvOutro && cvOutro > 0 ? cvOutro : undefined;
  return Number(cv);
}

export const ehBomba = (m: Motor) => m.uso === 'irrigacao' || m.uso === 'poco';
export const motorCv = (m: Motor) => cvNumero(m.cv, m.cvOutro);

/** Bombas com potência conhecida, da maior para a menor. */
export function bombas(p: Pedido): { cv: number; motor: Motor }[] {
  return (p.motores ?? [])
    .filter(ehBomba)
    .map((motor) => ({ cv: motorCv(motor) ?? 0, motor }))
    .filter((b) => b.cv > 0)
    .sort((a, b) => b.cv - a.cv);
}

export function maiorBombaCv(p: Pedido): number | undefined {
  return bombas(p)[0]?.cv;
}

/** Pré-dimensionamento: cv × 750 × 2 ÷ 615, para cima em múltiplos de 14. */
export function preDimensionar(cv: number): { placas: number; kwp: number } {
  const bruto = (cv * 750 * FATOR) / MODULO_WP;
  const placas = Math.ceil(bruto / MULTIPLO) * MULTIPLO;
  const kwp = Math.round(placas * MODULO_WP / 100) / 10;
  return { placas, kwp };
}

/** Uma linha por relógio para a ficha interna: descrição, transformador e tipo de conta. */
export function notasRelogios(p: Pedido): string[] {
  return (p.relogios ?? [])
    .map((r, i) => {
      const trafo =
        r.trafo === 'nao_sei' ? 'trafo: não sabe'
        : r.trafo === 'outro' ? (r.trafoOutro ? `trafo ${r.trafoOutro} kVA` : 'trafo: outro')
        : r.trafo ? `trafo ${r.trafo.replace('.', ',')} kVA` : '';
      const tipo = TIPOS_CONTA.find((t) => t.v === r.tipoConta)?.l ?? '';
      const conta = r.contaFotos?.length ? 'conta anexada' : r.contaPorWhatsapp ? 'conta vem pelo WhatsApp' : '';
      const partes = [r.descricao?.trim(), trafo, tipo, conta].filter(Boolean);
      return partes.length ? `Relógio ${i + 1}: ${partes.join(' · ')}.` : '';
    })
    .filter(Boolean);
}

// ------------------------------------------------------------------
// Etapa 0 · qualificação
// ------------------------------------------------------------------

export type Qualificacao = 'potencial' | 'pesquisando' | 'fora';

export function qualificar(p: Pedido): Qualificacao {
  // Bomba solar: só 15 cv pra cima. Fica fora quem só tem bomba menor (potência conhecida).
  if (linhaDe(p) === 'irrigacao') {
    const bs = bombas(p);
    const temDesconhecida = (p.motores ?? []).some((m) => ehBomba(m) && motorCv(m) === undefined);
    if (bs.length > 0 && bs[0].cv < CORTE_CV && !temDesconhecida) return 'fora';
  }
  if (p.prazo === 'pesquisando') return 'pesquisando';
  return 'potencial';
}

/** Bateria: potencial quem paga demanda ou tem queda que para a produção. */
export function bateriaTemPerfil(p: Pedido): boolean {
  return p.pagaDemanda === 'sim' || p.quedaParaProducao === 'sim';
}

// ------------------------------------------------------------------
// Triagem final · quatro respostas + caminho curto
// ------------------------------------------------------------------

export type Resposta = 'proposta' | 'falta_dado' | 'engenheiro' | 'nao_atende' | 'caminho_curto';
export type Classe = 'quente' | 'morno' | 'frio';

export interface Triagem {
  linha: Linha;
  resposta: Resposta;
  classe: Classe;
  /** Motivo de cada "o engenheiro analisa", uma frase cada, para o produtor. */
  motivos: string[];
  /** O que falta para a proposta sair, para o produtor completar. */
  faltando: string[];
  /** Observações só para a Irriga (ficha interna). */
  notasInternas: string[];
  /** Uma linha por bomba de 15 cv pra cima. */
  preDimensionamento?: { cv: number; placas: number; kwp: number }[];
}

function temAnexo(lista?: unknown[]): boolean {
  return Array.isArray(lista) && lista.length > 0;
}

export function classificar(p: Pedido): Classe {
  if (p.prazo === 'pesquisando') return 'frio';
  if (linhaDe(p) === 'bateria' && !bateriaTemPerfil(p)) return 'frio';
  const decisorRespondeu = p.decisor === 'eu' || p.decisor === 'socio_familia';
  const prazoCurto = p.prazo === 'ate_3' || p.prazo === '3_6';
  const pagamentoEscolhido = !!p.pagamento && p.pagamento !== 'nao_sei';
  const anexou = temAnexo(p.contaFotos) || temAnexo(p.plaquinhaFotos);
  return decisorRespondeu && prazoCurto && pagamentoEscolhido && anexou ? 'quente' : 'morno';
}

export function triar(p: Pedido): Triagem {
  const linha: Linha = linhaDe(p) ?? 'irrigacao';
  const motivos: string[] = [];
  const faltando: string[] = [];
  const notasInternas: string[] = [];
  const classe = classificar(p);

  const bs = bombas(p).filter((b) => b.cv >= CORTE_CV);
  const pre = linha === 'irrigacao' && bs.length ? bs.map((b) => ({ cv: b.cv, ...preDimensionar(b.cv) })) : undefined;
  const motores = p.motores ?? [];

  const q = qualificar(p);
  if (q === 'fora') {
    return { linha, resposta: 'nao_atende', classe: 'frio', motivos, faltando, notasInternas };
  }
  if (q === 'pesquisando') {
    return { linha, resposta: 'caminho_curto', classe: 'frio', motivos, faltando, notasInternas, preDimensionamento: pre };
  }

  if (linha === 'bateria') {
    if (p.dor?.length) notasInternas.push(`Dor: ${p.dor.join(', ')}${p.dorTexto ? ` · "${p.dorTexto}"` : ''}.`);
    notasInternas.push(...notasRelogios(p));
    if (!bateriaTemPerfil(p)) {
      notasInternas.push('Não paga demanda e não tem queda que para a produção: avisar que a bateria dificilmente se paga.');
    }
    if (p.atividades?.includes('agroindustria') || p.atividades?.includes('industria')) {
      notasInternas.push('Tipo de proposta: industrial com bateria.');
    } else {
      notasInternas.push('Tipo de proposta: agro com bateria.');
    }
    if (!temAnexo(p.contaFotos)) {
      faltando.push(
        p.contaPorWhatsapp
          ? 'Conta de luz: mande pelo WhatsApp, no botão abaixo'
          : 'Foto ou PDF da conta de luz (sem ela não tem proposta de bateria)',
      );
      return { linha, resposta: 'falta_dado', classe, motivos, faltando, notasInternas };
    }
    motivos.push('Proposta de bateria é sempre feita pelo engenheiro em cima da sua conta de luz.');
    return { linha, resposta: 'engenheiro', classe, motivos, faltando, notasInternas };
  }

  // ---- Irrigação ----
  notasInternas.push('Tipo de proposta: agro com bombeamento (CFW500 + IrrigaBox).');
  if (motores.some((m) => m.uso === 'ventilacao' || m.uso === 'resfriador'))
    motivos.push('Ventilação e resfriador não vão em inversor de bombeamento: o engenheiro vê a melhor saída, que pode ser bateria.');
  if (motores.some((m) => m.uso === 'outro')) motivos.push('Tem motor de outro uso: o engenheiro confere a carga.');
  if (bombas(p).some((b) => b.cv < CORTE_CV))
    notasInternas.push('Tem bomba abaixo de 15 cv: fica anotada; a proposta vale para as de 15 cv pra cima.');
  if (bs.length > 1) notasInternas.push(`Bombas de potências diferentes: ${bs.map((b) => `${b.cv} cv`).join(', ')}. Um conjunto solar por bomba.`);
  if (bs.length > 0 && p.uf && p.uf !== 'BA') motivos.push('Fora da Bahia, o engenheiro confere o seu caso antes da proposta.');
  if (p.tensao === 'mono') motivos.push('Bomba monofásica: o engenheiro analisa.');
  if (typeof p.distanciaM === 'number' && p.distanciaM > DISTANCIA_REATOR_M)
    motivos.push('Placas a mais de 100 m da bomba: muda o cabo e entra reator.');
  if ((typeof p.horasDia === 'number' && p.horasDia > HORAS_SOL_MAX) || p.irrigaNoite === 'sim')
    motivos.push('Mais de 9 horas por dia ou irrigação à noite: o sol sozinho não cobre, entra complemento.');
  if (p.pagaDemanda === 'sim' || (p.contasNaPropriedade && p.contasNaPropriedade !== '1') || p.relogios?.some((r) => r.tipoConta === 'demanda'))
    motivos.push('Mais de uma conta de luz ou demanda contratada: pode caber unificação e bateria.');
  if (p.mesesIrriga?.length && p.mesesIrriga.length <= 4)
    notasInternas.push(`Irriga só ${p.mesesIrriga.length} meses no ano: poucos meses de uso alongam o retorno; avisar o produtor.`);
  notasInternas.push(...notasRelogios(p));
  if (p.naoPodeParar?.some((c) => c === 'ventilacao' || c === 'ordenha'))
    notasInternas.push('Tem ventilação de aviário ou resfriador: oferecer também a linha da bateria.');

  if (motivos.length > 0) {
    return { linha, resposta: 'engenheiro', classe, motivos, faltando, notasInternas, preDimensionamento: pre };
  }

  if (motores.some((m) => ehBomba(m) && motorCv(m) === undefined)) faltando.push('Potência da bomba (está na plaquinha do motor)');
  if (!p.tensao || p.tensao === 'nao_sei') faltando.push('Tensão da bomba (220, 380 ou 440 V)');
  if (!p.correnteA && !temAnexo(p.plaquinhaFotos)) faltando.push('Corrente da plaquinha do motor, ou a foto dela');
  if (typeof p.distanciaM !== 'number') faltando.push('Distância do lugar das placas até a bomba');
  if (!p.placasOnde || p.placasOnde === 'nao_sei') faltando.push('Onde ficam as placas: no solo ou no telhado');
  if (p.usoHoje === 'rede' && !temAnexo(p.contaFotos))
    faltando.push(p.contaPorWhatsapp ? 'Conta de luz: mande pelo WhatsApp, no botão abaixo' : 'Foto da conta de luz');

  if (faltando.length > 0) {
    return { linha, resposta: 'falta_dado', classe, motivos, faltando, notasInternas, preDimensionamento: pre };
  }
  return { linha, resposta: 'proposta', classe, motivos, faltando, notasInternas, preDimensionamento: pre };
}

// ------------------------------------------------------------------
// Resumo do pedido (tela de resumo e mensagem de WhatsApp)
// ------------------------------------------------------------------

const PAGAMENTO_CURTO: Record<string, string> = {
  avista: 'à vista',
  cartao: 'cartão',
  contrato: 'parcelado com a Irriga',
  banco: 'financiamento',
  consorcio: 'consórcio',
  fundo: 'fundo ou investidor',
  nao_sei: 'ver as formas de pagamento',
};

export function resumoPedido(p: Pedido): string {
  const partes: string[] = [];
  if (linhaDe(p) === 'irrigacao') {
    const cvs = bombas(p).map((b) => b.cv);
    if (cvs.length === 1) partes.push(`bomba de ${cvs[0]} cv`);
    if (cvs.length > 1) partes.push(`${cvs.length} bombas (${cvs.map((c) => `${c} cv`).join(' + ')})`);
    if (p.tensao && p.tensao !== 'nao_sei') partes.push(p.tensao === 'mono' ? 'monofásica' : `${p.tensao} V`);
    partes.push('com IrrigaBox');
    if (p.monitoramento === 'com') partes.push('com monitoramento');
    if (p.monitoramento === 'sem') partes.push('sem monitoramento');
    if (!p.monitoramento || p.monitoramento === 'ver_as_duas') partes.push('quero ver com e sem monitoramento');
    if (p.reserva === 'sim') partes.push('com inversor de reserva');
  } else {
    partes.push('bateria');
    if (p.pagaDemanda === 'sim') partes.push(p.demandaKw ? `demanda de ${p.demandaKw} kW` : 'paga demanda');
    if (p.quedaParaProducao === 'sim') partes.push('energia cai e para a produção');
  }
  if (p.pagamento) partes.push(PAGAMENTO_CURTO[p.pagamento] ?? p.pagamento);
  return partes.join(', ');
}

export function mensagemWhatsapp(p: Pedido, numero: string): string {
  const quem = [p.nome, p.propriedade && `da ${p.propriedade}`].filter(Boolean).join(', ');
  const onde = [p.municipio, p.uf].filter(Boolean).join('/');
  return [
    `Olá! Sou ${quem || 'produtor'}${onde ? `, de ${onde}` : ''}.`,
    `Mandei o pedido ${numero} pelo site.`,
    `Meu pedido: ${resumoPedido(p)}.`,
    ...(p.contaPorWhatsapp ? ['Vou mandar a conta de luz por aqui.'] : []),
  ].join('\n');
}
