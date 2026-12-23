import { useEffect, useState } from "react";

const links = ["Courses", "Teachers", "Prices"];

function DarkModeButton() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  return (
    <button
      type="button"
      aria-pressed={isDark}
      onClick={() => setIsDark(!isDark)}
      className="h-11 cursor-pointer rounded-lg border border-line px-3"
    >
      <span aria-hidden="true">{isDark ? "🌙" : "☀️"}</span>{" "}
      <span className="sr-only sm:not-sr-only">Dark mode</span>
    </button>
  );
}

function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
      <a href="#top" className="mr-auto text-lg font-bold">
        Learn&amp;Build
      </a>
      <DarkModeButton />
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="main-menu"
        onClick={() => setIsOpen(!isOpen)}
        className="h-11 cursor-pointer rounded-lg border border-line px-3 md:hidden"
      >
        Menu
      </button>
      <nav
        id="main-menu"
        aria-label="Main"
        className={`${isOpen ? "block" : "hidden"} w-full md:block md:w-auto`}
      >
        <ul className="flex flex-col md:flex-row md:gap-2">
          {links.map((link) => (
            <li key={link}>
              <a
                href={`#${link.toLowerCase()}`}
                onClick={() => setIsOpen(false)}
                className="block rounded-lg px-3 py-2.5 hover:bg-line/50"
              >
                {link}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export default SiteHeader;
