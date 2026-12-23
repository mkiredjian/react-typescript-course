import { useMemo } from "react";
import { cleanHtml } from "./cleanHtml";

/** The only component of the app that may use dangerouslySetInnerHTML. */
function RichText({ html }: { html: string }) {
  const clean = useMemo(() => ({ __html: cleanHtml(html) }), [html]);
  return <div dangerouslySetInnerHTML={clean} />;
}

export default RichText;
