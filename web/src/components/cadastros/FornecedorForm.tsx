"use client";

import { CadastroPessoaForm, type PessoaFormFields } from "@/components/cadastros/CadastroPessoaForm";

export function FornecedorForm({
  action,
  defaultValues,
  onSuccess,
  submitLabel = "Salvar fornecedor",
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string } | void>;
  defaultValues?: Partial<PessoaFormFields>;
  onSuccess?: () => void;
  submitLabel?: string;
}) {
  return (
    <CadastroPessoaForm
      action={action}
      submitLabel={submitLabel}
      defaultValues={defaultValues}
      onSuccess={onSuccess}
    />
  );
}
