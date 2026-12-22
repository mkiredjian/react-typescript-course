import { useEffect, useEffectEvent, useState } from "react";

const pages = ["/home", "/products", "/contact"];

type LoggerProps = {
  url: string;
  cartCount: number;
  onLog: (text: string) => void;
};

function Logger({ url, cartCount, onLog }: LoggerProps) {
  const logVisit = useEffectEvent((visitedUrl: string) => {
    onLog(`Visited ${visitedUrl} with ${cartCount} items in the cart`);
  });

  useEffect(() => {
    logVisit(url);
  }, [url]);

  return null;
}

function VisitLogger() {
  const [url, setUrl] = useState(pages[0]);
  const [cartCount, setCartCount] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  return (
    <div>
      {pages.map((page) => (
        <button key={page} onClick={() => setUrl(page)} aria-pressed={page === url}>
          {page}
        </button>
      ))}
      <button onClick={() => setCartCount(cartCount + 1)}>Cart: {cartCount} (+1)</button>
      <Logger
        url={url}
        cartCount={cartCount}
        onLog={(text) => setLog((current) => [...current, text])}
      />
      <ul>
        {log.map((text, index) => (
          <li key={index}>{text}</li>
        ))}
      </ul>
    </div>
  );
}

export default VisitLogger;
