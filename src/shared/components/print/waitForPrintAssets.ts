function waitForImage(img: HTMLImageElement): Promise<void> {
  if (!img.getAttribute("src")) {
    return Promise.reject(new Error("print-image-missing-src"));
  }
  const loaded =
    img.complete && img.naturalWidth > 0
      ? Promise.resolve()
      : new Promise<void>((resolve, reject) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => reject(new Error("print-image-failed")), {
            once: true,
          });
        });
  return loaded.then(() => img.decode().catch(() => undefined));
}

/**
 * Resolves once every image in the template has loaded and decoded and the
 * document's fonts are ready. Rejects when an image fails, has no source, or
 * the wait passes `timeoutMs`.
 */
export async function waitForPrintAssets(
  root: HTMLElement | null,
  timeoutMs = 8000,
): Promise<void> {
  if (!root) throw new Error("print-root-missing");

  const images = Array.from(root.querySelectorAll("img"));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("print-assets-timeout")), timeoutMs);
  });

  try {
    await Promise.race([Promise.all(images.map(waitForImage)), timeout]);
  } finally {
    clearTimeout(timer);
  }

  await document.fonts.ready;
}
