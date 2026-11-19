# Dashboard

## Descrição
Home gerencial/operacional com KPIs e filas recentes.

## Objetivo
Visão rápida do estado da oficina e atalhos.

## Usuários
Gestor e vendedor.

## Fluxo
1. Login → Dashboard
2. Lê KPIs (propostas, OF, vendas, receber, pagar, estoque)
3. Clica KPI ou item recente → módulo

## Telas
- /dashboard

## Componentes
PageHeader, Card, KpiStrip, Badge, Table compacta

## Estados
Loading server · Empty nas listas

## Ações
Navegar para módulos

## Regras
Dados reais Prisma · Sem mock
