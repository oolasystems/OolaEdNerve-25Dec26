import { useEffect } from "react";

/**
 * Reports the embedded applicant page's full content height to the trusted
 * Oola Systems parent page. The parent validates origin and iframe source.
 */
export default function EmbeddedFrameBridge() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("embed") === "1") {
      window.sessionStorage.setItem("ednerve_embed_mode", "1");
    }

    const embedded = window.sessionStorage.getItem("ednerve_embed_mode") === "1";
    if (!embedded || window.parent === window) return;

    let targetOrigin: string;
    try {
      if (!document.referrer) return;
      targetOrigin = new URL(document.referrer).origin;
    } catch {
      return;
    }

    document.documentElement.classList.add("ednerve-embedded");
    document.body.classList.add("ednerve-embedded");

    let frameRequest = 0;

    const reportHeight = () => {
      window.cancelAnimationFrame(frameRequest);
      frameRequest = window.requestAnimationFrame(() => {
        const root = document.documentElement;
        const body = document.body;
        const height = Math.ceil(Math.max(
          root.scrollHeight,
          root.offsetHeight,
          root.getBoundingClientRect().height,
          body.scrollHeight,
          body.offsetHeight,
          body.getBoundingClientRect().height
        ));

        window.parent.postMessage(
          { type: "EDNERVE_FRAME_RESIZE", height },
          targetOrigin
        );
      });
    };

    const resizeObserver = new ResizeObserver(reportHeight);
    resizeObserver.observe(document.documentElement);
    resizeObserver.observe(document.body);

    const mutationObserver = new MutationObserver(reportHeight);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });

    window.addEventListener("load", reportHeight);
    window.addEventListener("resize", reportHeight);
    window.addEventListener("pageshow", reportHeight);

    // Fonts, images and asynchronously rendered content can change page height
    // after the initial React render.
    void document.fonts?.ready.then(reportHeight);
    Array.from(document.images).forEach((image) => {
      if (!image.complete) {
        image.addEventListener("load", reportHeight, { once: true });
        image.addEventListener("error", reportHeight, { once: true });
      }
    });

    reportHeight();
    const first = window.setTimeout(reportHeight, 120);
    const second = window.setTimeout(reportHeight, 500);

    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
      window.cancelAnimationFrame(frameRequest);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("load", reportHeight);
      window.removeEventListener("resize", reportHeight);
      window.removeEventListener("pageshow", reportHeight);
      document.documentElement.classList.remove("ednerve-embedded");
      document.body.classList.remove("ednerve-embedded");
    };
  }, []);

  return null;
}
