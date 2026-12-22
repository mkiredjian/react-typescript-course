const data = [40, 65, 30, 80, 55];

function HeavyChart() {
  return (
    <svg width="220" height="90" role="img" aria-label="Sales of five months">
      {data.map((value, index) => (
        <rect key={index} x={index * 44} y={90 - value} width="34" height={value} fill="#646cff" />
      ))}
    </svg>
  );
}

export default HeavyChart;
