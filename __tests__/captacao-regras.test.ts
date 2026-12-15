import { describe, expect, it } from 'vitest';
import { classificar, preDimensionar, qualificar, triar } from '@/lib/captacao/regras';
import type { Pedido } from '@/lib/captacao/tipos';

const foto = [{ path: 'x/1.jpg', nome: 'conta.jpg', mime: 'image/jpeg', bytes: 10 }];

const irrigacaoCompleta: Pedido = {
  necessidade: 'irrigar',
  atividades: ['plantio'],
  motores: [{ uso: 'irrigacao', cv: '25' }],
  uf: 'BA',
  prazo: 'ate_3',
  decisor: 'eu',
  tensao: '380',
  correnteA: 33,
  distanciaM: 60,
  placasOnde: 'solo',
  usoHoje: 'diesel',
  pagamento: 'banco',
  plaquinhaFotos: foto,
};

describe('pré-dimensionamento (615 Wp, regra de 200%, múltiplo de 14)', () => {
  it.each([
    [15, 42, 25.8],
    [25, 70, 43.1],
    [50, 126, 77.5],
  ])('%i cv → %i placas, %f kWp', (cv, placas, kwp) => {
    expect(preDimensionar(cv)).toEqual({ placas, kwp });
  });
});

describe('qualificação', () => {
  it('só bomba abaixo de 15 cv fica fora', () => {
    const p: Pedido = { necessidade: 'irrigar', motores: [{ uso: 'irrigacao', cv: 'outro', cvOutro: 12 }] };
    expect(qualificar(p)).toBe('fora');
    expect(triar(p).resposta).toBe('nao_atende');
  });
  it('bomba de potência desconhecida não fica fora: falta dado', () => {
    const p: Pedido = { ...irrigacaoCompleta, motores: [{ uso: 'irrigacao', cv: 'nao_sei' }] };
    expect(qualificar(p)).toBe('potencial');
    expect(triar(p).faltando[0]).toMatch(/Potência/);
  });
  it('diesel em bomba vai para a linha da bomba solar', () => {
    const t = triar({ ...irrigacaoCompleta, necessidade: 'diesel', dor: ['bomba_diesel'] });
    expect(t.linha).toBe('irrigacao');
  });
  it('só pesquisando vai para o caminho curto, frio', () => {
    const t = triar({ ...irrigacaoCompleta, prazo: 'pesquisando' });
    expect(t.resposta).toBe('caminho_curto');
    expect(t.classe).toBe('frio');
    expect(t.preDimensionamento?.[0].placas).toBe(70);
  });
});

describe('triagem da irrigação', () => {
  it('Bahia, 25 cv, dados completos: proposta em preparo e quente', () => {
    const t = triar(irrigacaoCompleta);
    expect(t.resposta).toBe('proposta');
    expect(t.classe).toBe('quente');
  });
  it('fora da Bahia: engenheiro analisa', () => {
    expect(triar({ ...irrigacaoCompleta, uf: 'MG' }).resposta).toBe('engenheiro');
  });
  it('duas bombas de potências diferentes: um pré-dimensionamento por bomba, a menor de 15 anotada', () => {
    const t = triar({
      ...irrigacaoCompleta,
      motores: [
        { uso: 'irrigacao', cv: '25' },
        { uso: 'poco', cv: '15' },
        { uso: 'irrigacao', cv: 'outro', cvOutro: 7.5 },
      ],
    });
    expect(t.resposta).toBe('proposta');
    expect(t.preDimensionamento?.map((x) => x.placas)).toEqual([70, 42]);
    expect(t.notasInternas.join(' ')).toMatch(/abaixo de 15 cv/);
  });
  it('motor de ventilação: engenheiro analisa', () => {
    const t = triar({ ...irrigacaoCompleta, motores: [{ uso: 'irrigacao', cv: '25' }, { uso: 'ventilacao', cv: '15' }] });
    expect(t.resposta).toBe('engenheiro');
  });
  it('distância acima de 100 m: engenheiro analisa', () => {
    expect(triar({ ...irrigacaoCompleta, distanciaM: 150 }).resposta).toBe('engenheiro');
  });
  it('sem tensão e sem distância: falta dado, com a lista', () => {
    const t = triar({ ...irrigacaoCompleta, tensao: 'nao_sei', distanciaM: undefined });
    expect(t.resposta).toBe('falta_dado');
    expect(t.faltando).toHaveLength(2);
  });
  it('quem não decide ou prazo longo fica morno', () => {
    expect(classificar({ ...irrigacaoCompleta, decisor: 'gerente_tecnico' })).toBe('morno');
    expect(classificar({ ...irrigacaoCompleta, prazo: '6_12' })).toBe('morno');
  });
});

describe('triagem da bateria', () => {
  const bateria: Pedido = { necessidade: 'conta_alta', pagaDemanda: 'sim', prazo: 'ate_3', decisor: 'eu' };
  it('nunca é recusada: sem conta, falta dado', () => {
    expect(triar(bateria).resposta).toBe('falta_dado');
  });
  it('com conta: o engenheiro analisa', () => {
    expect(triar({ ...bateria, contaFotos: foto }).resposta).toBe('engenheiro');
  });
  it('sem demanda e sem queda: frio, com aviso interno', () => {
    const t = triar({ ...bateria, pagaDemanda: 'nao', quedaParaProducao: 'nao', contaFotos: foto });
    expect(t.classe).toBe('frio');
    expect(t.notasInternas.join(' ')).toMatch(/dificilmente se paga/);
  });
});
