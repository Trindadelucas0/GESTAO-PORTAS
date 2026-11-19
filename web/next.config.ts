import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  serverExternalPackages: ["@react-pdf/renderer"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async redirects() {
    return [
      { source: "/oficina", destination: "/dashboard", permanent: false },
      { source: "/clientela", destination: "/cadastros/clientes", permanent: false },
      { source: "/mais", destination: "/dashboard", permanent: false },
      { source: "/tabela", destination: "/configuracoes/materiais", permanent: false },
      { source: "/ajustes", destination: "/configuracoes", permanent: false },
    ];
  },
};

export default nextConfig;
