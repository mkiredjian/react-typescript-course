import Panel from "./Panel";

function App() {
  return (
    <main>
      <Panel title="Your cart" actions={<button>Empty cart</button>}>
        <p>2 products</p>
      </Panel>
      <Panel title="Help">
        <p>Write to support@example.com</p>
      </Panel>
    </main>
  );
}

export default App;
