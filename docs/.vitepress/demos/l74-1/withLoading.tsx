import type { ComponentType } from "react";

type WithLoadingProps = { isLoading: boolean };

export function withLoading<P extends object>(Component: ComponentType<P>) {
  function WithLoading({ isLoading, ...props }: P & WithLoadingProps) {
    if (isLoading) return <p>Loading...</p>;
    return <Component {...(props as unknown as P)} />;
  }

  WithLoading.displayName = `withLoading(${Component.displayName ?? Component.name})`;
  return WithLoading;
}
