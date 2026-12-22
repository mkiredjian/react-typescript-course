import { createContext, useContext } from "react";
import type { ReactNode } from "react";

const LevelContext = createContext(0);

function Section({ children }: { children: ReactNode }) {
  const level = useContext(LevelContext);
  return (
    <LevelContext value={level + 1}>
      <section className="card">{children}</section>
    </LevelContext>
  );
}

function Title({ children }: { children: ReactNode }) {
  const level = useContext(LevelContext);
  return <strong style={{ fontSize: `${1.6 - level * 0.2}rem` }}>{children}</strong>;
}

function LevelDemo() {
  return (
    <Section>
      <Title>Book</Title>
      <Section>
        <Title>Chapter</Title>
        <Section>
          <Title>Lesson</Title>
        </Section>
      </Section>
    </Section>
  );
}

export default LevelDemo;
