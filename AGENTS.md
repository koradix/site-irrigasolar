# Irrigasolar — orientação de trabalho

## Direção atual

- Leia `referencias/direcao-visual.md` e `referencias/projetos-confirmados.md` antes de mudar páginas institucionais.
- Fonte de verdade visual: `app/globals.css`, `tailwind.config.ts` e `app/layout.tsx`. Desde 07/12/2026 (decisão do proprietário): marrom #4A2E26, marrom-escuro #2B1A15, amarelo #F8C028 e branco; títulos em Anton, caixa alta; texto em Manrope. Os tokens mantêm os nomes antigos (`forest`, `copper`, `paper`); só os valores mudaram. Documentos antigos (verde, serifa, Archivo) não substituem esses tokens.
- Slogan único e assinatura do rodapé: "Água e energia para o homem do campo." Nenhuma outra frase ocupa esse lugar.
- Sem rótulos pequenos em caixa alta ("IRRIGASOLAR ENGENHARIA" etc.); `Eyebrow` não desenha nada. A única etiqueta aprovada é "CASE".
- Parceria WEG (confirmada pelo proprietário em 07/12/2026): "Mais de 10 anos de parceria com a WEG". Usar só essa frase; não escrever "certificado", "oficial" ou "autorizado" sem documento. Logo WEG só do arquivo oficial (`public/assets/img/logo-weg.png`), sem redesenho.
- Chamada única: "Chame o Engenheiro!" (WhatsApp). Fala com o produtor: frases curtas, "a Irriga", "bomba de 15 cv pra cima", "sem rede, sem diesel".
- Home: `components/marketing/HomeProdutor.tsx`. As seções antigas da home continuam no repositório, sem uso.
- Não usar a foto aérea do reservatório com galpão (`portfolio/abilio-nascimento/01.webp`) em página nova.
- Posicionamento: engenharia para agronegócio, BESS e irrigação solar off-grid. IrrigaBox é complementar.
- Use fotos reais da empresa para pessoas e portfólio; fotos conceituais não comprovam execução.
- Não invente potência, autonomia, economia, município, depoimentos ou certificações.
- Preserve originais e rastreie cada derivado. Limpeza estética pode remover lixo solto, mas não condições técnicas, equipamentos ou detalhes de segurança. Confira logotipos e pessoas após edição generativa.
- Não comite materiais internos de curadoria, documentos de clientes, credenciais ou segredos. O repositório é público. Respeite `.gitignore`.
- Preserve alterações existentes. Não publique automaticamente em produção por concluir uma revisão visual.

## Verificação

- Para alterações de código, execute `npm run typecheck`, os testes relevantes e `npm run build`.
- Para layout/fotos, confira desktop e celular no navegador: imagens carregadas, sem rolagem horizontal, texto legível e pessoas bem enquadradas.
- Registre no relatório o que foi implementado, o que foi apenas proposto e o que depende de dados do cliente.
- Confirme o destino e o mecanismo de deploy antes de uma publicação. Nunca force push.
