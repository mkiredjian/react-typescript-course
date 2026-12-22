import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import type { FallbackProps } from "react-error-boundary";

function ErrorMessage({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert" className="card">
      <p>Something went wrong: {error instanceof Error ? error.message : "unknown"}</p>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
}

function Weather({ city }: { city: string }) {
  if (city === "") throw new Error("Please choose a city");
  return <p>☀️ It is sunny in {city}.</p>;
}

function RetryDemo() {
  const [city, setCity] = useState("Yerevan");

  return (
    <div>
      <button onClick={() => setCity("")}>Remove the city</button>
      <ErrorBoundary
        FallbackComponent={ErrorMessage}
        onReset={() => setCity("Yerevan")}
        onError={(error) => console.info("Send this to a monitoring service:", error)}
      >
        <Weather city={city} />
      </ErrorBoundary>
    </div>
  );
}

export default RetryDemo;
