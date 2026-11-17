# Suite de testes de cálculo (scraping visível)

Rodado em: 2026-07-29T19:50:48.528Z
Cenários OK: **10/10**
Regras inferidas PASS: **13/14**

## Cadeia validada numericamente

```
valorFabricacao = (custoMateriais + custoSolda) / (1 - margem/100) + custoFrete
valorVenda      = valorFabricacao + custoInstalacao
comissao        = valorVenda * comissaoPerc/100
imposto         = valorVenda * impostoPerc/100
valorFinal      = valorVenda + imposto + comissao
```

Serviços (`instalacao`, `frete`, `solda`) e impostos vão em **`config`**. Ajuste de largura é aplicado no **front** antes do POST (`orc.largura` efetiva).

## Config usada
```json
{
  "margem": 25,
  "margemParceiro": 25,
  "comissaoPadrao": 5,
  "impostoPadrao": 8,
  "impostoServicoPadrao": 6,
  "nota": "instalacao/frete/solda devem ir em config do POST, não em orc"
}
```

## Inferências

- **[PASS]** fab = (mat + solda)/(1-margem) + frete
  ```json
  {
    "rule": "fab = (mat + solda)/(1-margem) + frete",
    "esperado": 2270.86,
    "obtido": 2270.86,
    "pass": true
  }
  ```
- **[PASS]** venda = fab + instalacao
  ```json
  {
    "rule": "venda = fab + instalacao",
    "esperado": 3770.86,
    "obtido": 3770.86,
    "pass": true
  }
  ```
- **[PASS]** imposto = 8% * venda
  ```json
  {
    "rule": "imposto = 8% * venda",
    "esperado": 301.67,
    "obtido": 301.67,
    "pass": true
  }
  ```
- **[PASS]** comissao = 5% * venda
  ```json
  {
    "rule": "comissao = 5% * venda",
    "esperado": 188.54,
    "obtido": 188.54,
    "pass": true
  }
  ```
- **[PASS]** final = venda + imposto + comissao
  ```json
  {
    "rule": "final = venda + imposto + comissao",
    "esperado": 4261.07,
    "obtido": 4261.07,
    "pass": true
  }
  ```
- **[PASS]** front aplica atras_vao+guia7 → largura 3.60 enviada
  ```json
  {
    "rule": "front aplica atras_vao+guia7 → largura 3.60 enviada",
    "larguraEnviada": 3.6,
    "larguraLaminaAPI": 3.6,
    "pass": true
  }
  ```
- **[PASS]** front aplica mista+guia7 → largura 3.49
  ```json
  {
    "rule": "front aplica mista+guia7 → largura 3.49",
    "larguraEnviada": 3.49,
    "larguraLaminaAPI": 3.49,
    "pass": true
  }
  ```
- **[PASS]** front aplica entre_paredes → largura 3.38
  ```json
  {
    "rule": "front aplica entre_paredes → largura 3.38",
    "larguraEnviada": 3.38,
    "larguraLaminaAPI": 3.38,
    "pass": true
  }
  ```
- **[PASS]** config.instalacao paramétrica (1500→2000 muda venda +500)
  ```json
  {
    "rule": "config.instalacao paramétrica (1500→2000 muda venda +500)",
    "deltaVenda": 500,
    "c04_inst": 2000,
    "pass": true
  }
  ```
- **[PASS]** config.solda entra na fab com margem
  ```json
  {
    "rule": "config.solda entra na fab com margem",
    "deltaFab": 240,
    "esperado": 240,
    "pass": true
  }
  ```
- **[PASS]** config.frete entra 1:1 na fab (sem margem)
  ```json
  {
    "rule": "config.frete entra 1:1 na fab (sem margem)",
    "deltaFab": 250,
    "esperado": 250,
    "pass": true
  }
  ```
- **[FAIL esperado]** config com serviços 0 zera solda/frete/inst — API trata `0` como ausente e usa default 280/350/1500 (não é bug do teste)
  ```json
  {
    "rule": "config com serviços 0 zera solda/frete/inst",
    "custoSolda": 280,
    "custoFrete": 350,
    "custoInstalacao": 1500,
    "pass": false,
    "nota": "Na API Denara, 0 é falsy → default. Clone local deve aceitar 0 de verdade."
  }
  ```
- **[PASS]** sem impostoPadrao → imposto 0 e final = venda + comissão
  ```json
  {
    "rule": "sem impostoPadrao → imposto 0 e final = venda + comissão",
    "imposto": 0,
    "final": 3959.403,
    "esperadoFinal": 3959.4,
    "pass": true
  }
  ```
- **[PASS]** precoCliente = custo / (1 - margem/100)
  ```json
  {
    "rule": "precoCliente = custo / (1 - margem/100)",
    "material": "Lâmina lisa fechada Ch.22",
    "custo": 132.9,
    "margem": 25,
    "precoCalculado": 177.2,
    "pass": true
  }
  ```

## Cenários

| ID | largLamina | solda | frete | inst | fab | venda | final | motor |
|---|---|---|---|---|---|---|---|---|
| C01_base_atras_vao | 3.6 | 280 | 350 | 1500 | 2270.8599999999997 | 3770.8599999999997 | 4261.0718 | Motor AC 200kg |
| C02_mista | 3.49 | 280 | 350 | 1500 | 2269.9726666666666 | 3769.9726666666666 | 4260.069113333333 | Motor AC 200kg |
| C03_entre_paredes | 3.38 | 280 | 350 | 1500 | 2269.0853333333334 | 3769.0853333333334 | 4259.066426666666 | Motor AC 200kg |
| C04_inst_2000 | 3.6 | 280 | 350 | 2000 | 2270.8599999999997 | 4270.86 | 4826.0718 | Motor AC 200kg |
| C05_solda_100 | 3.6 | 100 | 350 | 1500 | 2030.86 | 3530.8599999999997 | 3989.8718 | Motor AC 200kg |
| C06_frete_100 | 3.6 | 280 | 100 | 1500 | 2020.86 | 3520.8599999999997 | 3978.5717999999997 | Motor AC 200kg |
| C07_servicos_zero | 3.6 | 280 | 350 | 1500 | 2270.8599999999997 | 3770.8599999999997 | 4261.0718 | Motor AC 200kg |
| C08_area_grande | 6 | 280 | 350 | 1500 | 1702.993333333333 | 3202.993333333333 | 3619.382466666666 | Motor AC 500kg |
| C09_alta_upgrade | 3 | 280 | 350 | 1500 | 1610.1933333333334 | 3110.1933333333336 | 3514.5184666666673 | Motor AC 300kg |
| C10_sem_imposto | 3.6 | 280 | 350 | 1500 | 2270.8599999999997 | 3770.8599999999997 | 3959.403 | Motor AC 200kg |

JSON: `captures/calc-suite-report.json` e `captures/calc-suite-full.json`