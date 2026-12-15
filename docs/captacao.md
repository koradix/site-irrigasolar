# Páginas de captura e triagem (15/12/2026)

Fluxo validado pelo proprietário em 15/12/2026. Duas páginas, uma por anúncio:

- `/bomba-solar`: irrigação solar (bomba de 15 cv pra cima, IrrigaBox).
- `/bateria`: bateria para fazenda e indústria.

Elas não aparecem no menu e não são indexadas (`noindex`). Não têm menu, rodapé do site nem botão flutuante de WhatsApp (`components/layout/SiteChrome.tsx`).

## Caminho do produtor

1. Começo (qualificação, só toques): necessidade, atividade, porte, estado, prazo e quem decide.
   - Bomba abaixo de 10 cv: "não atendemos agora" e opção "me avise".
   - "Estou só pesquisando": caminho curto, com pré-dimensionamento e pedido de material.
2. Dados essenciais (bomba ou energia), com "Por que pedimos isso" e "Não sei".
3. Melhora a proposta (opcional, pode pular).
4. Decisão e contato: IrrigaBox já incluída, monitoramento ("quero ver as duas" marcado), reserva, o que pesa mais, forma de pagamento, resumo do pedido e prova (Marcus e CASE Alfredo).
5. Resposta na hora: proposta em preparo, falta um dado, o engenheiro analisa, não atende ou caminho curto. O botão "Chame o Engenheiro!" abre o WhatsApp do produtor com o pedido já escrito.

Regras em `lib/captacao/regras.ts` (testes em `__tests__/captacao-regras.test.ts`). Prazo prometido: `PRAZO_PROPOSTA_DIAS_UTEIS`.

## Onde o pedido fica guardado (base do CRM)

`POST /api/captacao` grava na tabela `pedidos` do Supabase, com linha, classe (quente, morno, frio), resposta da triagem, status de atendimento e origem do anúncio (utm). Para ligar:

1. Rodar `supabase/migrations/2026-12-15_pedidos.sql` no SQL Editor do Supabase.
2. Conferir na Vercel: `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (e o bucket privado `orcamentos-anexos`, do `supabase/schema.sql`, para as fotos).

Sem o banco, a página funciona do mesmo jeito: o produtor recebe a resposta e o pedido chega pelo WhatsApp que ele envia.
