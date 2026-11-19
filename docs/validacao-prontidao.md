# Validação: dá para montar o sistema com o que temos?

**Veredicto: SIM para o MVP escolar (núcleo orçamento + calibração + módulos principais).**  
Após o re-scrape de gaps (2026-07-29), a base está suficiente. Itens ainda finos não bloqueiam a montagem — são formulários secundários ou detalhes de UI.

Arquivos novos do gap-fill:

- [`captures/gaps-fill.json`](captures/gaps-fill.json)
- [`captures/catalogo-dump.json`](captures/catalogo-dump.json) — 26 materiais + 14 motores com id/custo/cap
- [`captures/config-calculo-text.txt`](captures/config-calculo-text.txt)

---

## Checklist de prontidão

| Área | Status | Fonte |
|---|---|---|
| Login / auth Bearer | OK | scrape + network |
| Menu completo + permissões de abas | OK | Usuários (gap-fill) |
| Config Empresa/Margens/Custos/Impostos/Prazos | OK | gap-fill ConfigGerais/* |
| Materiais + Motores (lista real) | OK | catalogo-dump.json |
| Fórmula preço = custo/(1−margem) | OK | testes T01 |
| Matriz instalação × guia | OK | prints + T02–T04 |
| Motor/eixo por área + upgrade altura | OK | config-calculo-text + T07 |
| Offset eixo −4, trava a cada 7 | OK | prints + API BOM |
| Cadeia valorFinal (margem, inst, frete, imposto 8%, comissão 5%) | OK | calc-retry.json |
| Orçamento Materiais / Serviços | OK | prints + T08/T09 |
| Fluxos OF → estoque → expedição; compra → pagar | OK | fluxos.md |
| Cadastros: Cliente / Fornecedor / Produto / Serviço | OK | forms no gaps-fill |
| Nova venda (campos + formas pagamento) | OK | gaps-fill |
| Contas a Pagar (mesmos filtros do receber) | OK | gaps-fill |
| Usuários + perfis + checklist de abas | OK | gaps-fill |
| Wizard Porta (campos) | OK via **prints** | scrape wizard falhou navegação; prints cobrem |
| Pintura (agenda + orçamento) | OK | prints-pintura + pintura-seed.json |
| RH Novo funcionário (campos detalhados) | OK | prints-rh + rh-seed.json |
| RH Folha / Faltas | OK | gerar folha + tipos; faltas + desconto folha |
| RH Férias / Calendário | PARCIAL | abas existem; form detalhado ainda sem print |
| Transportadoras (form) | OK | mesmo schema cliente/fornecedor (prints-cadastros) |
| Relatórios / Conciliação / Metas / Folha / Férias | SUPERFICIAL | enough for stubs escolares |
| PDF layout pixel-perfect | N/A | montar layout próprio |

---

## O que o re-scrape corrigiu

1º scrape tinha navegação errada (várias telas gravaram Cadastros/Materiais por engano).  
Gap-fill confirmou de verdade:

- Config Gerais (todas as abas)
- Configuração de Cálculo com “Motor recomendado” / Área|Peso
- Catálogo API 26+14
- Forms: Novo cliente, fornecedor, produto, serviço, Nova venda
- Usuários completo (abas + perfis Produção/Financeiro/Vendedor/Admin)
- Contas a Pagar

---

## Lacunas restantes (não bloqueiam MVP)

| Lacuna | Impacto | Mitigação |
|---|---|---|
| Form Novo funcionário / Folha / Faltas | OK via prints | seed `rh-seed.json` |
| Form Férias / Calendário RH | baixo | stub ou print depois |
| Form Transportadoras | OK | espelha Cliente/Fornecedor |
| Wizard Porta não aberto no 2º scrape | baixo | prints Cliente/Porta/Acabamento/Detalhes já detalhados |
| `config_calculo` null no JSON da API | médio | regras no texto da tela + prints; motor local documentado |
| Cores Fita PVC / lista completa Acabamento | baixo | select livre ou seed “Branco/RAL” |
| Detalhe Expedição com pacote real | baixo | modelar pacote + QR quando houver OF |

---

## Conclusão prática

**Dá para montar o sistema funcional** na ordem:

1. Config + catálogo (seed de `catalogo-dump.json`)  
2. Motor de cálculo local (`regras-calculo.md` + `calc-retry.json`)  
3. Orçamento Porta + listagem  
4. Materiais/Serviços/Revendedor  
5. Compras/Estoque/Cadastros (forms já documentados)  
6. Produção/Expedição/Vendas/Financeiro  
7. RH/Pintura (com stubs onde faltar form)

Não é necessário novo scrape para começar o MVP.  
Se quiser fechar 100% dos forms secundários depois: rodar `node scripts/scrape-gaps.mjs` de novo focando RH + Transportadoras + wizard Porta.
