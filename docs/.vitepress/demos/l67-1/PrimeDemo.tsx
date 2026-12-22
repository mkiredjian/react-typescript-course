import { useMemo, useState } from "react";

function countPrimes(limit: number): number {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let isPrime = true;
    for (let i = 2; i * i <= n; i++) {
      if (n % i === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) count++;
  }
  return count;
}

function PrimeDemo() {
  const [limit, setLimit] = useState(100_000);
  const [text, setText] = useState("");

  const primes = useMemo(() => countPrimes(limit), [limit]);

  return (
    <div>
      <button onClick={() => setLimit(limit + 100_000)}>Increase the limit</button>
      <p>
        There are {primes} prime numbers up to {limit}.
      </p>
      <label>
        Type here, it stays fast:{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
    </div>
  );
}

export default PrimeDemo;
