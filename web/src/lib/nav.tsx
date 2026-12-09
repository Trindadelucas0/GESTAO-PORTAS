import {
  AppstoreOutlined,
  BankOutlined,
  BuildOutlined,
  CarOutlined,
  CheckSquareOutlined,
  ContainerOutlined,
  DashboardOutlined,
  DollarOutlined,
  FileAddOutlined,
  FileTextOutlined,
  FormatPainterOutlined,
  InboxOutlined,
  LineChartOutlined,
  PieChartOutlined,
  SettingOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  SlidersOutlined,
  SolutionOutlined,
  SwapOutlined,
  TeamOutlined,
  ToolOutlined,
  UserOutlined,
} from "@ant-design/icons";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

/** Menu organizado: Dashboard primeiro — propostas NÃO são a home */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Sistema",
    items: [{ href: "/dashboard", label: "Dashboard", icon: <DashboardOutlined /> }],
  },
  {
    title: "Comercial",
    items: [
      { href: "/propostas", label: "Propostas", icon: <FileTextOutlined /> },
      { href: "/propostas/nova", label: "Nova proposta", icon: <FileAddOutlined /> },
      { href: "/gestao", label: "Gestão / aprovar", icon: <CheckSquareOutlined /> },
      { href: "/vendas", label: "Vendas", icon: <ShoppingCartOutlined /> },
    ],
  },
  {
    title: "Operação",
    items: [
      { href: "/producao", label: "Produção (OF)", icon: <BuildOutlined /> },
      { href: "/expedicao", label: "Expedição", icon: <CarOutlined /> },
      { href: "/compras", label: "Compras", icon: <ContainerOutlined /> },
      { href: "/estoque", label: "Estoque", icon: <InboxOutlined /> },
      { href: "/pintura", label: "Pintura", icon: <FormatPainterOutlined /> },
    ],
  },
  {
    title: "Financeiro",
    items: [
      { href: "/financeiro/receber", label: "A receber", icon: <DollarOutlined /> },
      { href: "/financeiro/recibos", label: "Recibos", icon: <FileTextOutlined /> },
      { href: "/financeiro/pagar", label: "A pagar", icon: <BankOutlined /> },
      { href: "/financeiro/fluxo", label: "Fluxo de caixa", icon: <LineChartOutlined /> },
      { href: "/financeiro/relatorios", label: "Relatórios", icon: <PieChartOutlined /> },
      { href: "/financeiro/contas", label: "Contas e plano de contas", icon: <AppstoreOutlined /> },
      { href: "/financeiro/conciliacao", label: "Conciliação", icon: <SwapOutlined /> },
      { href: "/financeiro/metas", label: "Metas", icon: <SlidersOutlined /> },
    ],
  },
  {
    title: "Cadastros",
    items: [
      { href: "/cadastros/clientes", label: "Clientes", icon: <TeamOutlined /> },
      { href: "/cadastros/fornecedores", label: "Fornecedores", icon: <ShopOutlined /> },
      { href: "/cadastros/produtos", label: "Produtos", icon: <InboxOutlined /> },
      { href: "/cadastros/servicos", label: "Serviços", icon: <ToolOutlined /> },
      { href: "/cadastros/transportadoras", label: "Transportadoras", icon: <CarOutlined /> },
      { href: "/rh", label: "RH", icon: <SolutionOutlined /> },
    ],
  },
  {
    title: "Configurações",
    items: [
      { href: "/configuracoes", label: "Gerais da oficina", icon: <SettingOutlined /> },
      { href: "/configuracoes/materiais", label: "Materiais e motores", icon: <ToolOutlined /> },
      { href: "/configuracoes/calculo", label: "Regras de cálculo", icon: <SlidersOutlined /> },
      { href: "/usuarios", label: "Usuários", icon: <UserOutlined /> },
    ],
  },
];

/** Item do menu cujo href melhor casa com a rota atual. */
export function activeNavKey(pathname: string): string {
  const all = NAV_GROUPS.flatMap((g) => g.items);
  if (pathname === "/dashboard" || pathname === "/oficina") return "/dashboard";
  if (pathname.startsWith("/propostas/nova")) return "/propostas/nova";
  if (pathname.startsWith("/propostas")) return "/propostas";
  const match = all
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.href ?? "";
}

export function navLabel(pathname: string): string {
  const key = activeNavKey(pathname);
  return NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === key)?.label ?? "";
}
