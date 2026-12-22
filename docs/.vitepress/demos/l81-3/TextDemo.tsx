import Text from "./Text";

function TextDemo() {
  return (
    <div>
      <Text as="h3" size="large">
        A heading
      </Text>
      <Text>A normal paragraph</Text>
      <Text as="a" href="https://react.dev">
        A link with href
      </Text>
    </div>
  );
}

export default TextDemo;
