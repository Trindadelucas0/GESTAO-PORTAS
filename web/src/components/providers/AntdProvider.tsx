"use client";

import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App, ConfigProvider } from "antd";
import ptBR from "antd/locale/pt_BR";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { antdTheme } from "@/theme/tokens";

dayjs.locale("pt-br");

const validateMessages = {
  required: "Campo obrigatório.",
  types: {
    email: "E-mail inválido.",
    number: "Informe um número.",
  },
  number: {
    min: "Mínimo: ${min}.",
    max: "Máximo: ${max}.",
  },
  string: {
    max: "Máximo de ${max} caracteres.",
  },
};

export function AntdProvider({ children }: { children: React.ReactNode }) {
  return (
    <AntdRegistry>
      <ConfigProvider
        locale={ptBR}
        theme={antdTheme}
        form={{ validateMessages, requiredMark: "optional" }}
      >
        <App component={false}>{children}</App>
      </ConfigProvider>
    </AntdRegistry>
  );
}
