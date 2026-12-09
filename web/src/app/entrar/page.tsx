"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Flex, Form, Input, Typography } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { ProductMark } from "@/components/Brand";
import { PRODUCT_NAME } from "@/lib/branding";

const { Title, Text } = Typography;

type LoginForm = { email: string; password: string };

export default function EntrarPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onFinish(values: LoginForm) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        // Só culpa as credenciais no 401. Banco fora (503) tem mensagem própria.
        if (data.error) setError(data.error);
        else if (res.status === 401) setError("Credenciais inválidas. Verifique e-mail e senha.");
        else if (res.status === 503)
          setError("Banco de dados indisponível. Verifique se o PostgreSQL está rodando.");
        else setError("Não foi possível entrar. Tente novamente.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Falha de rede. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Flex
      align="center"
      justify="center"
      style={{
        minHeight: "100dvh",
        padding: "48px 16px",
        background:
          "radial-gradient(ellipse 80% 60% at 15% 0%, rgba(198,40,40,0.12), transparent 55%), radial-gradient(ellipse 70% 50% at 100% 90%, rgba(38,38,38,0.12), transparent 50%), var(--page-bg)",
      }}
    >
      <div className="page-enter" style={{ width: "100%", maxWidth: 420 }}>
        <Flex vertical align="center" gap={12} style={{ marginBottom: 28 }}>
          <ProductMark size={112} />
          <Title
            level={1}
            style={{
              margin: 0,
              fontFamily: 'var(--font-barlow-condensed), "Barlow Condensed", sans-serif',
              fontSize: "clamp(32px, 10vw, 44px)",
              letterSpacing: "-0.02em",
              textAlign: "center",
            }}
          >
            {PRODUCT_NAME}
          </Title>
          <Text type="secondary" style={{ textAlign: "center" }}>
            Gestão comercial, produção e financeiro para empresas de portas
          </Text>
          <Text className="pwa-install-hint" type="secondary">
            No celular, abra o menu do navegador e escolha Adicionar à tela inicial. O ícone fica com o nome GP Portas.
          </Text>
        </Flex>

        <Card title="Entrar">
          <Form<LoginForm>
            layout="vertical"
            requiredMark={false}
            onFinish={onFinish}
          >
            <Form.Item
              name="email"
              label="E-mail corporativo"
              rules={[{ required: true, message: "Informe o e-mail." }, { type: "email" }]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                autoComplete="username"
                placeholder="voce@oficina.com.br"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Senha"
              rules={[{ required: true, message: "Informe a senha." }]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                autoComplete="current-password"
                placeholder="Sua senha"
              />
            </Form.Item>

            {error ? <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} /> : null}

            <Button type="primary" size="large" htmlType="submit" loading={loading} block>
              Entrar
            </Button>
          </Form>
        </Card>
      </div>
    </Flex>
  );
}
