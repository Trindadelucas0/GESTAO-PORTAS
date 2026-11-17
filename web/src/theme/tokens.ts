import type { ThemeConfig } from "antd";

/** Marca Gestão Portas — engrenagem vermelha + grafite da logo LH Portas Automáticas. */
export const BRAND = {
  red: "#C62828",
  redDark: "#991B1B",
  redSoft: "#FDECEC",
  graphite: "#262626",
  graphiteSoft: "#3A3A3A",
  silver: "#9CA3AF",
  ok: "#15803D",
  warn: "#B45309",
  danger: "#C62828",
  info: "#1D4ED8",
} as const;

/** Paleta para gráficos (recharts), na ordem de uso das séries. */
export const CHART_COLORS = [
  BRAND.red,
  BRAND.graphite,
  BRAND.silver,
  "#E57373",
  "#6B7280",
  "#7F1D1D",
];

export const FONT_FAMILY =
  'var(--font-archivo), "Archivo", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: BRAND.red,
    colorInfo: BRAND.info,
    colorSuccess: BRAND.ok,
    colorWarning: BRAND.warn,
    colorError: BRAND.danger,
    colorLink: BRAND.red,
    colorBgLayout: "#F4F5F7",
    colorTextBase: "#1F2023",
    borderRadius: 6,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    wireframe: false,
  },
  components: {
    Layout: {
      headerBg: "#FFFFFF",
      headerHeight: 56,
      headerPadding: "0 16px",
      bodyBg: "#F4F5F7",
      siderBg: BRAND.graphite,
      triggerBg: BRAND.graphiteSoft,
    },
    Menu: {
      darkItemBg: BRAND.graphite,
      darkSubMenuItemBg: BRAND.graphite,
      darkItemSelectedBg: BRAND.red,
      darkItemSelectedColor: "#FFFFFF",
      darkItemHoverBg: BRAND.graphiteSoft,
      darkItemColor: "rgba(255,255,255,0.78)",
      darkGroupTitleColor: "rgba(255,255,255,0.38)",
      itemMarginInline: 8,
      itemHeight: 38,
    },
    Button: {
      fontWeight: 500,
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
    },
    Card: {
      headerFontSize: 15,
      headerHeight: 46,
      paddingLG: 16,
    },
    Table: {
      headerBg: "#FAFAFA",
      headerColor: "#595959",
      rowHoverBg: BRAND.redSoft,
      cellPaddingBlock: 10,
      borderRadius: 6,
    },
    Statistic: {
      contentFontSize: 24,
      titleFontSize: 12,
    },
    Steps: {
      iconSize: 30,
    },
    Form: {
      itemMarginBottom: 16,
      verticalLabelPadding: "0 0 4px",
    },
    Descriptions: {
      itemPaddingBottom: 8,
    },
  },
};
