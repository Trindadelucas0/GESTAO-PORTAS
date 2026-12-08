"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Drawer,
  Dropdown,

  Layout,
  Menu,
  Typography,
  theme,
  type MenuProps,
} from "antd";
import { LogoutOutlined, MenuOutlined, UserOutlined } from "@ant-design/icons";
import { NAV_GROUPS, activeNavKey, navLabel } from "@/lib/nav";
import { rotaPermitida } from "@/lib/abas";
import { CompanyBrand, CompanyIdentityProvider, CompanyMark } from "@/components/Brand";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const SIDER_WIDTH = 236;
const SIDER_COLLAPSED = 72;

function useMenuItems(abas: string[] | null): MenuProps["items"] {
  return useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        key: group.title,
        type: "group" as const,
        label: group.title,
        children: group.items
          .filter((item) => rotaPermitida(item.href, abas))
          .map((item) => ({
            key: item.href,
            icon: item.icon,
            label: <Link href={item.href}>{item.label}</Link>,
          })),
      })).filter((group) => (group.children?.length ?? 0) > 0),
    [abas],
  );
}

export function AppShell({
  children,
  userName,
  abas = null,
  companyName,
  companyLogoUrl,
}: {
  children: React.ReactNode;
  userName: string;
  /** `null` libera todas as abas. */
  abas?: string[] | null;
  companyName: string;
  companyLogoUrl: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { token } = theme.useToken();
  const items = useMenuItems(abas);

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [swRegistered, setSWRegistered] = useState(false);

  const selectedKey = activeNavKey(pathname);
  const currentLabel = navLabel(pathname);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!swRegistered && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).then(
        (registration) => {
          setSWRegistered(true);
          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (installingWorker == null) return;
            installingWorker.onstatechange = () => {
              if (installingWorker.state === "installed") {
                if (navigator.serviceWorker.controller) {
                  // At this point the app is freshly cached
                }
              }
            };
          };
        }
      );
    }
  }, [swRegistered]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/entrar");
    router.refresh();
  }

  const menu = (
    <Menu
      mode="inline"
      theme="dark"
      items={items}
      selectedKeys={selectedKey ? [selectedKey] : []}
      style={{ borderInlineEnd: "none", background: "transparent" }}
    />
  );

  const sidebarHeader = (dark: boolean) => (
    <div
      style={{
        height: 56,
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.1)" : token.colorSplit}`,
        flexShrink: 0,
      }}
    >
      <CompanyBrand
        name={companyName}
        logoUrl={companyLogoUrl}
        size={32}
        showName={!dark || !collapsed}
        color={dark ? "#fff" : undefined}
      />
    </div>
  );

  return (
    <CompanyIdentityProvider value={{ name: companyName, logoUrl: companyLogoUrl }}>
      <Layout style={{ minHeight: "100dvh" }} hasSider>
      <Sider
        className="shell-sider"
        width={SIDER_WIDTH}
        collapsedWidth={SIDER_COLLAPSED}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
      >
        {sidebarHeader(true)}
        <div style={{ paddingTop: 8, paddingBottom: 56 }}>{menu}</div>
      </Sider>

      <Drawer
        placement="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={SIDER_WIDTH}
        closable={false}
        styles={{
          body: { padding: 0, background: "var(--brand-graphite)" },
          header: { display: "none" },
          content: { background: "var(--brand-graphite)" },
        }}
      >
        <div
          style={{
            height: 56,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <CompanyBrand name={companyName} logoUrl={companyLogoUrl} size={32} color="#fff" />
        </div>
        <div style={{ paddingTop: 8 }}>{menu}</div>
      </Drawer>

      <Layout
        className="shell-main"
        style={
          {
            "--sider-w": `${collapsed ? SIDER_COLLAPSED : SIDER_WIDTH}px`,
          } as React.CSSProperties
        }
      >
        <Header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            gap: 12,
            borderBottom: `1px solid ${token.colorSplit}`,
            paddingInline: 16,
            minHeight: 56,
          }}
        >
          <Button
            className="shell-mobile-only"
            type="text"
            icon={<MenuOutlined />}
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menu"
            style={{
              minWidth: 44,
              minHeight: 44,
            }}
          />

          <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center" }}>
            <span className="shell-desktop-only">
              <Text strong style={{ fontSize: 15 }}>
                {currentLabel || companyName}
              </Text>
            </span>
            <span className="shell-mobile-only">
              <CompanyBrand name={companyName} logoUrl={companyLogoUrl} size={28} />
            </span>
          </div>

          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                { key: "user", label: userName, disabled: true },
                { type: "divider" },
                {
                  key: "logout",
                  icon: <LogoutOutlined />,
                  label: "Sair",
                  danger: true,
                  onClick: () => void logout(),
                },
              ],
            }}
          >
            <Button type="text" style={{ height: 40, paddingInline: 8 }}>
              <Avatar size={28} icon={<UserOutlined />} style={{ background: "var(--brand-red)" }} />
              <span style={{ marginInlineStart: 8, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }}>
                {userName.split(" ")[0]}
              </span>
            </Button>
          </Dropdown>
        </Header>

        <Content className="shell-content">
          <div style={{ maxWidth: 1600, margin: "0 auto", width: "100%", padding: "0 16px" }}>{children}</div>
        </Content>

        <div className="shell-corner-brand shell-corner-brand--left no-print" aria-hidden="true">
          <CompanyMark name={companyName} logoUrl={companyLogoUrl} size={72} decorative />
        </div>
        <div className="shell-corner-brand shell-corner-brand--right no-print" aria-hidden="true">
          <CompanyMark name={companyName} logoUrl={companyLogoUrl} size={72} decorative />
        </div>
      </Layout>
      </Layout>
    </CompanyIdentityProvider>
  );
}
