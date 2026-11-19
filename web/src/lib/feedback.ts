"use client";

import { App } from "antd";

/**
 * Feedback padrão do sistema (substitui o antigo `toast` do sonner).
 * Precisa do <App> do antd no provider — ver src/components/providers/AntdProvider.tsx.
 */
export function useFeedback() {
  const { message, modal, notification } = App.useApp();

  return {
    message,
    modal,
    notification,
    success: (content: string) => message.success(content),
    error: (content: string) => message.error(content),
    info: (content: string) => message.info(content),
    warning: (content: string) => message.warning(content),
    loading: (content: string) => message.loading(content),
    confirmDelete: (options: {
      title?: string;
      content?: string;
      onOk: () => void | Promise<void>;
    }) =>
      modal.confirm({
        title: options.title ?? "Excluir registro?",
        content: options.content ?? "Esta ação não pode ser desfeita.",
        okText: "Excluir",
        okButtonProps: { danger: true },
        cancelText: "Cancelar",
        onOk: options.onOk,
      }),
  };
}
