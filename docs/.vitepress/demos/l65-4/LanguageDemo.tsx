import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

const texts = {
  en: { greeting: "Good morning", change: "Passer au français" },
  fr: { greeting: "Bonjour", change: "Switch to English" },
};

type Language = keyof typeof texts;

type LanguageContextValue = {
  t: (typeof texts)[Language];
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  return (
    <LanguageContext
      value={{
        t: texts[language],
        toggleLanguage: () => setLanguage(language === "en" ? "fr" : "en"),
      }}
    >
      {children}
    </LanguageContext>
  );
}

function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (value === null) throw new Error("useLanguage needs LanguageProvider");
  return value;
}

function Greeting() {
  const { t, toggleLanguage } = useLanguage();
  return (
    <p>
      {t.greeting}! <button onClick={toggleLanguage}>{t.change}</button>
    </p>
  );
}

function LanguageDemo() {
  return (
    <LanguageProvider>
      <Greeting />
    </LanguageProvider>
  );
}

export default LanguageDemo;
