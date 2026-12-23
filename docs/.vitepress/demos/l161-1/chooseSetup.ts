export type Needs = {
  mustBeFoundByGoogle: boolean;
  isBehindLogin: boolean;
  changesRarely: boolean;
  hasOwnBackend: boolean;
};

export type Advice = { setup: string; reason: string };

export function chooseSetup(needs: Needs): Advice {
  if (needs.isBehindLogin && !needs.mustBeFoundByGoogle) {
    return {
      setup: "Vite (SPA)",
      reason: "No search engine sees these pages. Static files are simple and cheap to run.",
    };
  }
  if (needs.mustBeFoundByGoogle && needs.changesRarely) {
    return {
      setup: "Static pages (Astro, VitePress or Next.js)",
      reason: "The HTML is created once while building. Nothing is faster.",
    };
  }
  if (needs.mustBeFoundByGoogle) {
    return {
      setup: "A framework with server rendering (Next.js, React Router)",
      reason: "Each visitor and each search engine gets complete, current HTML.",
    };
  }
  return {
    setup: "Vite (SPA)",
    reason: needs.hasOwnBackend
      ? "Your backend already exists. A second server would only be more work."
      : "The simplest start. You can change to a framework if you need one.",
  };
}
