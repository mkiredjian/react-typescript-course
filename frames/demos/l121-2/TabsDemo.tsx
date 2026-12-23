import Tabs from "./Tabs";
import "./tabs.css";

function TabsDemo() {
  return (
    <Tabs
      label="Product information"
      tabs={[
        { id: "about", title: "Description", content: "A lamp made of oak and steel." },
        { id: "size", title: "Size", content: "40 cm high, 1.2 kg" },
        { id: "reviews", title: "Reviews", content: "4.8 of 5 stars" },
      ]}
    />
  );
}

export default TabsDemo;
