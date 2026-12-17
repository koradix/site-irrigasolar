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

/** Botões de potência do motor: só 15 cv pra cima (decisão de 15/12/2026). Abaixo disso, "outro". */
export const CV_OPCOES = ['15', '20', '25', '30', '40', '50', '60', '75', '100', 'outro', 'nao_sei'] as const;
export type CvOpcao = (typeof CV_OPCOES)[number];

/** Para que serve cada motor. Ventilação e resfriador não vão para inversor de bombeamento. */
export const USOS_MOTOR = [
  { v: 'irrigacao', l: 'Bomba de irrigação' },
  { v: 'poco', l: 'Bomba de poço ou bebedouro' },
  { v: 'ventilacao', l: 'Ventilação' },
  { v: 'resfriador', l: 'Resfriador ou câmara fria' },
  { v: 'outro', l: 'Outro motor' },
] as const;
export type UsoMotor = (typeof USOS_MOTOR)[number]['v'];

export interface Motor {
  uso?: UsoMotor;
  cv?: CvOpcao;
  cvOutro?: number;
}

/** A dor por trás de cada motivo de bateria ou diesel. */
export const DORES: Record<'conta_alta' | 'energia_cai' | 'diesel', { titulo: string; opcoes: { v: string; l: string }[] }> = {
  conta_alta: {
    titulo: 'O que mais pesa na conta de luz?',
    opcoes: [
      { v: 'multa_demanda', l: 'Multa de demanda' },
      { v: 'ponta', l: 'Horário de ponta caro' },
      { v: 'conta_geral', l: 'A conta é alta no geral' },
      { v: 'nao_sei', l: 'Não sei' },
    ],
  },
  energia_cai: {
    titulo: 'O que para quando a energia cai?',
    opcoes: [
      { v: 'ventilacao', l: 'Ventilação do aviário' },
      { v: 'ordenha', l: 'Ordenha e resfriador' },
      { v: 'camara_fria', l: 'Câmara fria' },
      { v: 'bombas', l: 'Bombas' },
      { v: 'maquinas', l: 'Máquinas da indústria' },
      { v: 'outro', l: 'Outro' },
    ],
  },
  diesel: {
    titulo: 'Onde vai o diesel?',
    opcoes: [
      { v: 'bomba_diesel', l: 'Bomba a diesel' },
      { v: 'gerador_queda', l: 'Gerador quando a energia cai' },
      { v: 'gerador_ponta', l: 'Gerador no horário de ponta' },
      { v: 'gerador_sem_rede', l: 'Gerador porque não tem rede' },
    ],
  },
};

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
  /** Respostas da pergunta da dor (múltipla escolha). */
  dor?: string[];
  dorTexto?: string;
  atividades?: Atividade[];
  motores?: Motor[];
  uf?: string;
  pagaDemanda?: 'sim' | 'nao' | 'nao_sei';
  quedaParaProducao?: 'sim' | 'nao';
  prazo?: Prazo;
  decisor?: Decisor;

  // Etapa 1 · essencial (irrigação; vale para a maior bomba)
  tensao?: Tensao;
  correnteA?: number;
  plaquinhaFotos?: Anexo[];
  distanciaM?: number;
  distanciaNaoSei?: boolean;
  placasOnde?: 'solo' | 'telhado' | 'nao_sei';
  usoHoje?: 'rede' | 'diesel' | 'novo';
  // Etapa 1 · essencial (bateria) e conta de luz das duas linhas
  contaFotos?: Anexo[];
  /** Algum relógio ficou de mandar a conta pelo WhatsApp. */
  contaPorWhatsapp?: boolean;
  demandaKw?: number;
  naoPodeParar?: string[];
  quedas?: 'mes' | 'semana' | 'dia';

  // Etapa 2 · melhora a proposta (opcional)
  horasDia?: number;
  /** Meses do ano em que irriga (1 = janeiro). */
  mesesIrriga?: number[];
  /** Um item por relógio (conta de luz) da propriedade. */
  relogios?: Relogio[];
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

export const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'] as const;

export const TRAFOS = [
  { v: '45', l: '45' },
  { v: '75', l: '75' },
  { v: '112.5', l: '112,5' },
  { v: '150', l: '150' },
  { v: '225', l: '225' },
  { v: '300', l: '300' },
  { v: '500', l: '500' },
  { v: 'outro', l: 'Outro' },
  { v: 'nao_sei', l: 'Não sei' },
] as const;

export const TIPOS_CONTA = [
  { v: 'rural', l: 'Rural comum' },
  { v: 'irrigante', l: 'Irrigante (desconto à noite)' },
  { v: 'demanda', l: 'Com demanda contratada' },
  { v: 'comercial', l: 'Comercial ou industrial' },
  { v: 'nao_sei', l: 'Não sei' },
] as const;

export interface Relogio {
  /** Ex.: "Relógio da bomba de captação". */
  descricao?: string;
  trafo?: string;
  trafoOutro?: number;
  tipoConta?: string;
  contaFotos?: Anexo[];
  /** Não anexou: vai mandar a conta pelo WhatsApp. */
  contaPorWhatsapp?: boolean;
}
