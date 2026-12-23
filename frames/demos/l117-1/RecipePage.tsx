import "./index.css";

const recipes = [
  { title: "Lentil soup", minutes: 35, level: "Easy", color: "from-amber-200 to-orange-500" },
  { title: "Tabbouleh", minutes: 25, level: "Easy", color: "from-lime-200 to-green-600" },
  { title: "Dolma", minutes: 90, level: "Medium", color: "from-emerald-200 to-teal-700" },
];

function RecipePage() {
  return (
    <main className="mx-auto max-w-5xl text-stone-800">
      <h1 className="text-2xl font-bold md:text-4xl">Recipes</h1>
      <p className="mt-1 text-stone-600">Three ideas for tonight</p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((recipe) => (
          <li
            key={recipe.title}
            className="group overflow-hidden rounded-2xl border border-stone-200 shadow-sm transition hover:shadow-lg"
          >
            <div className={`h-28 bg-linear-to-br ${recipe.color}`} />
            <div className="flex items-start justify-between gap-2 p-4">
              <div>
                <h2 className="font-semibold group-hover:text-teal-700">{recipe.title}</h2>
                <p className="text-sm text-stone-600">{recipe.minutes} minutes</p>
              </div>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium">
                {recipe.level}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default RecipePage;
