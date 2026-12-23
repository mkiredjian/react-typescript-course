export type Change = "style" | "app" | "react";
type File = { name: string; size: number; changesWith: Change[] };

// Real sizes of the admin dashboard, in kB with gzip
const plans: Record<"together" | "separate", File[]> = {
  together: [
    { name: "index.css", size: 4.6, changesWith: ["style"] },
    { name: "index.js (app and React)", size: 121.5, changesWith: ["app", "react"] },
    { name: "CustomersRoute.js", size: 17.3, changesWith: ["app", "react"] },
  ],
  separate: [
    { name: "index.css", size: 4.6, changesWith: ["style"] },
    { name: "react.js", size: 81.4, changesWith: ["react"] },
    { name: "index.js (app)", size: 40.0, changesWith: ["app", "react"] },
    { name: "CustomersRoute.js", size: 17.3, changesWith: ["app", "react"] },
  ],
};
export type Plan = keyof typeof plans;

/** Which files must a returning visitor load after this change? */
export function getReload(plan: Plan, change: Change) {
  const files = plans[plan].map(({ name, size, changesWith }) => ({
    name,
    size,
    isReloaded: changesWith.includes(change),
  }));
  const total = files.reduce((sum, { size, isReloaded }) => sum + (isReloaded ? size : 0), 0);
  return { files, total: Math.round(total) };
}
