import type { ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { toUserMessage } from "./errors";
import { report } from "./report";

/** A part of the page that can fail without taking the rest with it. */
function SafeArea({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ErrorBoundary
      onError={(error) => report(error, name)}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <div role="alert" className="card">
          <p>{toUserMessage(error).text} The rest of the page still works.</p>
          <button onClick={resetErrorBoundary}>Show again</button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}

export default SafeArea;
