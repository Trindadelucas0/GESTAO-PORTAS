# SystemOrc — documentação Fase 0 (somente spec)

Escopo deste pacote: **documentação** das regras, telas, selects, APIs e testes do Denara para base do projeto escolar.  
**Não inclui** implementação do app (UI própria fica para etapa futura).

| Artefato | Caminho |
|---|---|
| **UX por módulo (SaaS)** | [ux-index.md](ux-index.md) |
| Design system | [design-system.md](design-system.md) |
| Aceitação comercial | [aceitacao-comercial.md](aceitacao-comercial.md) |
| Análise geral | [denara-analise.md](denara-analise.md) |
| **Validação: dá para montar?** | [validacao-prontidao.md](validacao-prontidao.md) |
| Fluxos / comunicação | [fluxos.md](fluxos.md) |
| Regras de cálculo | [regras-calculo.md](regras-calculo.md) |
| **Suite calc (scraping visível)** | [calc-suite-resultados.md](calc-suite-resultados.md) |
| Inventário de telas | [telas-inventario.md](telas-inventario.md) |
| Resumo de selects | [selects-resumo.md](selects-resumo.md) |
| Capturas brutas | [captures/](captures/) |

### Capturas JSON

| Arquivo | Conteúdo |
|---|---|
| `captures/selects.json` | Todos os `<select>` nativos por tela |
| `captures/comunicacao-telas.json` | Fluxos + APIs observadas |
| `captures/network-log.json` | Network da sessão |
| `captures/screens-text.json` | Texto das telas |
| `captures/testes-resultados.json` | T01–T12 (12/12 pass) |
| `captures/testes-motor-local.json` | Validação das fórmulas locais |
| `captures/calc-retry.json` | Request/response real `/api/calcular` |
| `captures/calc-suite-report.json` | Suite visível C01–C10 + inferências |
| `captures/calc-probe-fields.json` | Probe: serviços em `config` |
| `captures/catalogo-dump.json` | 26 materiais + 14 motores (API) |
| `captures/gaps-fill.json` | Re-scrape: config, forms, usuários |
| `captures/config-calculo-seed.json` | Seed completo Config. Cálculo (prints 29/07) |
| `captures/config-gerais-seed.json` | Seed Empresa/Margens/Custos/Impostos/Prazos |
| `captures/prints-config/` | Prints da Configuração de Cálculo |
| `captures/wizard-porta-seed.json` | Campos/selects do wizard Porta (prints) |
| `captures/rh-seed.json` | Forms RH: funcionário, folha, faltas |
| `captures/cadastros-seed.json` | Forms Cadastros (incl. transportadora) |
| `captures/pintura-seed.json` | Agenda + orçamento pintura |
| `captures/prints-pintura/` | Prints Pintura |

### Como reexecutar o scrape

```bash
# variáveis de ambiente (não versionar)
set DENARA_EMAIL=...
set DENARA_PASSWORD=...
npm run scrape
npm run scrape:calc
node scripts/calc-retry.mjs
npm run test:rules
```
