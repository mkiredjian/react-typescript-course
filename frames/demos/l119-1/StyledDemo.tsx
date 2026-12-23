import { useState } from "react";
import styled, { ThemeProvider } from "styled-components";

const theme = {
  colors: { brand: "#0f766e", line: "#d1d5db", danger: "#b91c1c" },
  radius: "10px",
};

type AppTheme = typeof theme;

declare module "styled-components" {
  export interface DefaultTheme extends AppTheme {}
}

const Card = styled.article<{ $isSelected: boolean }>`
  max-width: 320px;
  padding: 16px;
  border: 2px solid
    ${({ $isSelected, theme }) => ($isSelected ? theme.colors.brand : theme.colors.line)};
  border-radius: ${({ theme }) => theme.radius};
  transition: border-color 0.2s;

  h3 {
    margin: 0;
  }
`;

const Button = styled.button`
  padding: 8px 16px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius};
  background: ${({ theme }) => theme.colors.brand};
  color: white;
  font: inherit;
  cursor: pointer;

  &:hover {
    filter: brightness(0.9);
  }
`;

const DangerButton = styled(Button)`
  background: ${({ theme }) => theme.colors.danger};
`;

function StyledDemo() {
  const [isSelected, setIsSelected] = useState(false);

  return (
    <ThemeProvider theme={theme}>
      <Card $isSelected={isSelected}>
        <h3>Room 12</h3>
        <p>Two beds, breakfast included</p>
        {isSelected ? (
          <DangerButton onClick={() => setIsSelected(false)}>Remove</DangerButton>
        ) : (
          <Button onClick={() => setIsSelected(true)}>Select</Button>
        )}
      </Card>
    </ThemeProvider>
  );
}

export default StyledDemo;
