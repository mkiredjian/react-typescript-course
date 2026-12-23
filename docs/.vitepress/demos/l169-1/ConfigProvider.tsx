import { createContext, use } from "react";
import type { ReactNode } from "react";
import type { Config } from "./config";

const ConfigContext = createContext<Config | null>(null);

export function ConfigProvider({ config, children }: { config: Config; children: ReactNode }) {
  return (
    <ConfigContext value={config}>
      {config.label && (
        <p
          style={{
            margin: 0,
            padding: 4,
            background: "#fde68a",
            color: "#111",
            textAlign: "center",
          }}
        >
          {config.label}
        </p>
      )}
      {children}
    </ConfigContext>
  );
}

// oxlint-disable-next-line react/only-export-components -- belongs to the provider
export function useConfig(): Config {
  const config = use(ConfigContext);
  if (!config) throw new Error("useConfig needs a <ConfigProvider>");
  return config;
}
