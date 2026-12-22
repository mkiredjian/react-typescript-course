function SlowPart() {
  const end = performance.now() + 100;
  while (performance.now() < end) {
    // Imitates a slow component
  }
  return <p>🐢 I need 100 ms</p>;
}

export default SlowPart;
