import { client } from "./client";

let isInstalled = false;

export function installInterceptors(write: (line: string) => void) {
  if (isInstalled) return;
  isInstalled = true;

  client.interceptors.request.use((config) => {
    config.headers.set("Accept-Language", "en");
    write(`→ ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      write(`← ${response.status}`);
      return response;
    },
    (error: unknown) => {
      write("← failed");
      return Promise.reject(error);
    },
  );
}
