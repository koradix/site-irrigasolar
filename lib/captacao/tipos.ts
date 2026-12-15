/**
 * Fluxo de captação validado pelo proprietário em 15/12/2026
 * (claude/Fluxo_Captacao_e_Triagem.md no projeto). Qualificação primeiro,
 * técnico depois. Os nomes dos campos são os mesmos da tabela `pedidos`
 * (supabase/migrations/2026-12-15_pedidos.sql), base do futuro CRM.
 */

export type Linha = 'irrigacao' | 'bateria';

export const NECESSIDADES = [
  { v: 'irrigar', l: 'Irrigar sem rede e sem diesel', linha: 'irrigacao' },
  { v: 'conta_alta', l: 'Conta de luz alta ou multa de demanda', linha: 'bateria' },
  { v: 'energia_cai', l: 'Energia que cai e para a produção', linha: 'bateria' },
  { v: 'diesel', l: 'Gasto alto com diesel', linha: 'bateria' },
] as const;
export type Necessidade = (typeof NECESSIDADES)[number]['v'];

export const ATIVIDADES = [
  { v: 'pecuaria', l: 'Pecuária' },
  { v: 'avicultura', l: 'Avicultura' },
  { v: 'suinocultura', l: 'Suinocultura' },
  { v: 'plantio', l: 'Plantio / lavoura' },
  { v: 'agroindustria', l: 'Agroindústria' },
  { v: 'industria', l: 'Indústria' },
  { v: 'outra', l: 'Outra' },
] as const;
export type Atividade = (typeof ATIVIDADES)[number]['v'];

/** Botões de tamanho da bomba. `menos_10` e `10_14` são faixas; o resto é cv. */
export const CV_OPCOES = ['menos_10', '10_14', '15', '20', '25', '30', '40', '50', '60', '75', '100', 'outro'] as const;
export type CvOpcao = (typeof CV_OPCOES)[number];

export const PRAZOS = [
  { v: 'ate_3', l: 'Até 3 meses' },
  { v: '3_6', l: '3 a 6 meses' },
  { v: '6_12', l: '6 a 12 meses' },
  { v: 'pesquisando', l: 'Estou só pesquisando' },
] as const;
export type Prazo = (typeof PRAZOS)[number]['v'];

export const DECISORES = [
  { v: 'eu', l: 'Eu' },
  { v: 'socio_familia', l: 'Eu e sócio ou família' },
  { v: 'gerente_tecnico', l: 'Sou gerente ou técnico da propriedade' },
] as const;
export type Decisor = (typeof DECISORES)[number]['v'];

export const TENSOES = [
  { v: '220', l: '220 V' },
  { v: '380', l: '380 V' },
  { v: '440', l: '440 V' },
  { v: 'mono', l: 'Monofásica' },
  { v: 'nao_sei', l: 'Não sei' },
] as const;
export type Tensao = (typeof TENSOES)[number]['v'];

export const USO_HOJE = [
  { v: 'rede', l: 'Sim, com energia da rede' },
  { v: 'diesel', l: 'Sim, com diesel' },
  { v: 'novo', l: 'Ainda não, vou começar' },
] as const;

export const PLACAS_ONDE = [
  { v: 'solo', l: 'No solo' },
  { v: 'telhado', l: 'No telhado' },
  { v: 'nao_sei', l: 'Não sei' },
] as const;

export const NAO_PODE_PARAR = [
  { v: 'ventilacao', l: 'Ventilação do aviário' },
  { v: 'ordenha', l: 'Ordenha e resfriador' },
  { v: 'camara_fria', l: 'Câmara fria' },
  { v: 'bombas', l: 'Bombas' },
  { v: 'maquinas', l: 'Máquinas da indústria' },
  { v: 'outro', l: 'Outro' },
] as const;

export const QUEDAS = [
  { v: 'mes', l: 'Algumas vezes por mês' },
  { v: 'semana', l: 'Toda semana' },
  { v: 'dia', l: 'Quase todo dia' },
] as const;

export const PESO_DECISAO = [
  { v: 'qualidade', l: 'Equipamento de primeira linha e garantia longa' },
  { v: 'entrada', l: 'Menor valor de entrada' },
  { v: 'parcela', l: 'Menor parcela por mês' },
  { v: 'rapidez', l: 'Estar funcionando o quanto antes' },
] as const;

export const PAGAMENTO = [
  { v: 'avista', l: 'À vista' },
  { v: 'cartao', l: 'Cartão' },
  { v: 'contrato', l: 'Parcelado em contrato com a Irriga' },
  { v: 'banco', l: 'Financiamento de banco' },
  { v: 'consorcio', l: 'Consórcio' },
  { v: 'fundo', l: 'Fundo ou investidor' },
  { v: 'nao_sei', l: 'Ainda não sei, quero ver as opções' },
] as const;

export const MONITORAMENTO = [
  { v: 'ver_as_duas', l: 'Quero ver as duas propostas' },
  { v: 'com', l: 'Com monitoramento' },
  { v: 'sem', l: 'Sem monitoramento' },
] as const;

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export interface Anexo {
  path: string;
  nome: string;
  mime: string;
  bytes: number;
}

/** Tudo o que o produtor responde. Só a Etapa 0 é obrigatória para classificar. */
export interface Pedido {
  // Etapa 0 · qualificação
  necessidade?: Necessidade;
  atividades?: Atividade[];
  cv?: CvOpcao;
  cvOutro?: number;
  uf?: string;
  pagaDemanda?: 'sim' | 'nao' | 'nao_sei';
  quedaParaProducao?: 'sim' | 'nao';
  prazo?: Prazo;
  decisor?: Decisor;

  // Etapa 1 · essencial (irrigação)
  quantidadeBombas?: number;
  tensao?: Tensao;
  correnteA?: number;
  plaquinhaFotos?: Anexo[];
  distanciaM?: number;
  distanciaNaoSei?: boolean;
  placasOnde?: 'solo' | 'telhado' | 'nao_sei';
  usoHoje?: 'rede' | 'diesel' | 'novo';
  // Etapa 1 · essencial (bateria) e conta de luz das duas linhas
  contaFotos?: Anexo[];
  demandaKw?: number;
  naoPodeParar?: string[];
  quedas?: 'mes' | 'semana' | 'dia';

  // Etapa 2 · melhora a proposta (opcional)
  horasDia?: number;
  irrigaNoite?: 'sim' | 'nao' | 'as_vezes';
  cultura?: string;
  areaHa?: number;
  internet?: 'sim' | 'nao' | 'fraco';
  contasNaPropriedade?: '1' | '2' | '3' | '4+';
  geradorKva?: number;
  temSolarKwp?: number;
  descricao?: string;

  // Etapa 3 · decisão e contato
  pesoDecisao?: string;
  pagamento?: string;
  monitoramento?: 'ver_as_duas' | 'com' | 'sem';
  reserva?: 'sim' | 'nao';
  outraProposta?: 'sim' | 'nao';
  indicacao?: string;
  nome?: string;
  whatsapp?: string;
  propriedade?: string;
  municipio?: string;
  consentimento?: boolean;
  avisarQuandoAtender?: boolean;

  // Rastreio de anúncio
  origem?: { utm_source?: string; utm_medium?: string; utm_campaign?: string; pagina?: string };
}

export function rotulo<T extends readonly { v: string; l: string }[]>(lista: T, v?: string): string {
  return lista.find((o) => o.v === v)?.l ?? '';
}
