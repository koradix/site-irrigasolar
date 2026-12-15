import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase';
import { cvNumero, linhaDe, triar, type Triagem } from '@/lib/captacao/regras';
import type { Pedido } from '@/lib/captacao/tipos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export interface CaptacaoResponse {
  success: boolean;
  numero?: string;
  triagem?: Triagem;
  salvo?: boolean;
  error?: string;
}

/** O mínimo para gravar um pedido; o resto das respostas vai junto, como veio. */
const minimoSchema = z
  .object({
    necessidade: z.enum(['irrigar', 'conta_alta', 'energia_cai', 'diesel']),
    nome: z.string().trim().min(2, 'Informe seu nome').max(120),
    whatsapp: z
      .string()
      .transform((v) => v.replace(/\D/g, ''))
      .refine((v) => v.length >= 10 && v.length <= 13, 'WhatsApp inválido'),
    consentimento: z.literal(true, { errorMap: () => ({ message: 'É preciso autorizar o uso dos dados' }) }),
  })
  .passthrough();

function gerarNumero(): string {
  const ano = new Date().getFullYear();
  const n = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
  return `IS-${ano}-${n}`;
}

/**
 * POST /api/captacao — recebe o pedido das páginas de captura, refaz a triagem
 * no servidor (não confia na do navegador) e grava na tabela `pedidos`. Se o
 * banco não estiver configurado, o produtor recebe a resposta do mesmo jeito
 * e o pedido segue pelo WhatsApp que ele envia.
 */
export async function POST(request: Request): Promise<NextResponse<CaptacaoResponse>> {
  let pedido: Pedido & { whatsapp: string };
  try {
    const raw = await request.json();
    if (JSON.stringify(raw).length > 60_000) throw new Error('grande demais');
    pedido = minimoSchema.parse(raw) as Pedido & { whatsapp: string };
  } catch (err) {
    const msg = err instanceof z.ZodError ? err.issues.map((i) => i.message).join('; ') : 'Pedido inválido';
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }

  const triagem = triar(pedido);
  const numero = gerarNumero();
  const cv = cvNumero(pedido.cv, pedido.cvOutro);
  const porte =
    linhaDe(pedido) === 'irrigacao'
      ? pedido.cv === 'menos_10'
        ? 'menos de 10 cv'
        : pedido.cv === '10_14'
          ? '10 a 14 cv'
          : cv
            ? `${cv} cv`
            : null
      : [pedido.pagaDemanda === 'sim' && 'paga demanda', pedido.quedaParaProducao === 'sim' && 'queda para a produção']
          .filter(Boolean)
          .join(' · ') || 'sem demanda e sem queda';

  let salvo = false;
  try {
    const { error } = await getSupabaseAdmin()
      .from('pedidos')
      .insert({
        numero,
        nome: pedido.nome,
        whatsapp: pedido.whatsapp,
        propriedade: pedido.propriedade ?? null,
        municipio: pedido.municipio ?? null,
        uf: pedido.uf ?? null,
        linha: triagem.linha,
        necessidade: pedido.necessidade,
        atividades: pedido.atividades ?? [],
        porte,
        prazo: pedido.prazo ?? null,
        decisor: pedido.decisor ?? null,
        resposta: triagem.resposta,
        classe: triagem.classe,
        motivos: triagem.motivos,
        faltando: triagem.faltando,
        notas_internas: triagem.notasInternas,
        utm_source: pedido.origem?.utm_source ?? null,
        utm_medium: pedido.origem?.utm_medium ?? null,
        utm_campaign: pedido.origem?.utm_campaign ?? null,
        pagina: pedido.origem?.pagina ?? null,
        respostas: pedido,
      });
    if (error) console.error('[captacao] erro ao gravar', error.message);
    else salvo = true;
  } catch (err) {
    console.error('[captacao] banco indisponível', err instanceof Error ? err.message : err);
  }

  return NextResponse.json({ success: true, numero, triagem, salvo });
}
