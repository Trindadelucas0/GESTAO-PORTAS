"use client";

import { Button, Flex, Input, Modal, Popconfirm, Space } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";

export function CrudDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  wide,
  footer = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
  footer?: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      onCancel={() => onOpenChange(false)}
      title={
        <div>
          <div>{title}</div>
          {description ? (
            <div style={{ fontSize: 13, fontWeight: 400, color: "var(--text-muted)", marginTop: 2 }}>
              {description}
            </div>
          ) : null}
        </div>
      }
      width={wide ? 760 : 520}
      footer={footer}
      destroyOnHidden
      styles={{
        body: { maxHeight: "68vh", overflowY: "auto", overflowX: "hidden", paddingTop: 8 },
      }}
    >
      {children}
    </Modal>
  );
}

export function ListToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Buscar…",
  actions,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  actions?: React.ReactNode;
}) {
  return (
    <Flex wrap align="center" justify="space-between" gap={12} style={{ marginBottom: 16 }}>
      <Input.Search
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={searchPlaceholder}
        allowClear
        style={{ maxWidth: 320, minWidth: 200, flex: 1 }}
        aria-label="Buscar"
      />
      {actions ? <Space wrap>{actions}</Space> : null}
    </Flex>
  );
}

export function RowActions({ children }: { children: React.ReactNode }) {
  return <Space size={4}>{children}</Space>;
}

export function EditButton({ onClick, label = "Editar" }: { onClick: () => void; label?: string }) {
  return (
    <Button type="link" size="small" icon={<EditOutlined />} onClick={onClick}>
      {label}
    </Button>
  );
}

export function DeleteButton({
  onConfirm,
  label = "Excluir",
  title = "Excluir registro?",
  description = "Esta ação não pode ser desfeita.",
  loading,
}: {
  onConfirm: () => void | Promise<void>;
  label?: string;
  title?: string;
  description?: string;
  loading?: boolean;
}) {
  return (
    <Popconfirm
      title={title}
      description={description}
      okText="Excluir"
      cancelText="Cancelar"
      okButtonProps={{ danger: true, loading }}
      onConfirm={onConfirm}
    >
      <Button type="link" size="small" danger icon={<DeleteOutlined />}>
        {label}
      </Button>
    </Popconfirm>
  );
}
