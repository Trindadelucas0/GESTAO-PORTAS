"use client";

import { useEffect } from "react";

/** Registra o aplicativo instalável em todas as telas, inclusive no login. */
export function PwaClient() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch(() => undefined);
  }, []);

  return null;
}
