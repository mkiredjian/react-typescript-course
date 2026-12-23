import Button from "./Button";
import { themes, useTheme } from "./useTheme";
import "./index.css";

function ThemeDemo() {
  const [theme, setTheme] = useTheme();

  return (
    <>
      <fieldset className="flex flex-wrap items-center gap-4">
        <legend className="mb-1 font-semibold">Theme</legend>
        {themes.map((item) => (
          <label key={item} className="flex items-center gap-1 capitalize">
            <input
              type="radio"
              name="theme"
              className="accent-brand"
              checked={theme === item}
              onChange={() => setTheme(item)}
            />
            {item}
          </label>
        ))}
      </fieldset>

      <article className="mt-6 max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-bold">Your trip to Yerevan</h2>
        <p className="mt-2 text-ink-soft">Three days in May, with a hotel near the center.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button>Book now</Button>
          <Button variant="secondary">Details</Button>
          <Button variant="ghost" size="small" className="px-6">
            Share
          </Button>
        </div>
      </article>
    </>
  );
}

export default ThemeDemo;
