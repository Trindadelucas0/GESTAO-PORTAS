"use client";

import { useEffect, useState } from "react";

/**
 * Largura de celular. O mesmo limite da casca (991px): acima disso a barra
 * lateral fica fixa; abaixo, vira gaveta. Começa em `false` para o servidor
 * e o primeiro render do navegador produzirem o mesmo HTML.
 */
export function useEhMovel(limite = 991): boolean {
  const [ehMovel, setEhMovel] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia(`(max-width: ${limite}px)`);
    const aplicar = () => setEhMovel(consulta.matches);
    aplicar();
    consulta.addEventListener("change", aplicar);
    return () => consulta.removeEventListener("change", aplicar);
  }, [limite]);

  return ehMovel;
}

/** Adia a atualização de um valor. A primeira leitura sai na hora. */
export function useAtraso<T>(valor: T, milissegundos = 400): T {
  const [atrasado, setAtrasado] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setAtrasado(valor), milissegundos);
    return () => clearTimeout(temporizador);
  }, [valor, milissegundos]);

  return atrasado;
}
