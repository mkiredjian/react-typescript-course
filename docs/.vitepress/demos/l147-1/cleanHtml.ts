import DOMPurify from "dompurify";

/** Keeps simple formatting and removes everything else. */
export function cleanHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "b", "strong", "i", "em", "ul", "ol", "li", "a", "code"],
    ALLOWED_ATTR: ["href"],
  });
}
