import { Tab, TabList, TabPanel, Tabs } from "./Tabs";

function TabsDemo() {
  return (
    <Tabs defaultTab="info">
      <TabList>
        <Tab id="info">Info</Tab>
        <Tab id="reviews">Reviews (2)</Tab>
        <Tab id="delivery">Delivery</Tab>
      </TabList>

      <TabPanel id="info">
        <p>A light laptop with a long battery life.</p>
      </TabPanel>
      <TabPanel id="reviews">
        <p>★★★★★ Great!</p>
        <p>★★★★☆ Good, but the fan is loud.</p>
      </TabPanel>
      <TabPanel id="delivery">
        <p>Two to four days.</p>
      </TabPanel>
    </Tabs>
  );
}

export default TabsDemo;
