"use client";

import { useEffect } from "react";

export function CustomCode({ html, position }: { html: string; position?: "header" | "footer" }) {
  useEffect(() => {
    if (!html?.trim()) return;
    const div = document.createElement("div");
    div.innerHTML = html;
    const target = position === "header" ? document.head : document.body;
    const scripts = div.querySelectorAll("script");
    scripts.forEach((oldScript) => {
      const newScript = document.createElement("script");
      Array.from(oldScript.attributes).forEach((attr) => newScript.setAttribute(attr.name, attr.value));
      newScript.textContent = oldScript.textContent;
      target.appendChild(newScript);
    });
    const rest = div.childNodes;
    rest.forEach((node) => {
      if (node instanceof HTMLElement && node.tagName !== "SCRIPT") {
        target.appendChild(node.cloneNode(true));
      }
    });
    return () => {
      scripts.forEach((s) => s.remove());
    };
  }, [html, position]);
  return null;
}
