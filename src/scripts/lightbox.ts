/*
  Case study lightbox: a click on a screenshot opens it full size. The image grows out of
  its thumbnail and shrinks back into it (shared element), so the eye never loses it.
  Interruptible: closing mid-opening reverses from wherever the image is.
*/

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function initLightbox(root: ParentNode = document) {
  const thumbs = [...root.querySelectorAll<HTMLImageElement>("[data-zoom] img")];
  if (!thumbs.length) return;

  const dialog = document.createElement("dialog");
  dialog.className = "lb";
  dialog.setAttribute("aria-label", "Enlarged image");
  dialog.innerHTML = `<img class="lb-img" alt="" /><button type="button" class="lb-close" aria-label="Close">Close <kbd>Esc</kbd></button>`;
  document.body.append(dialog);
  const big = dialog.querySelector<HTMLImageElement>(".lb-img")!;

  let source: HTMLImageElement | null = null;
  let anim: Animation | null = null;
  let closing = false;

  /** Transform that puts the big image exactly over the thumbnail. */
  function toThumb(from: HTMLImageElement) {
    const a = from.getBoundingClientRect();
    const b = big.getBoundingClientRect();
    const s = a.width / b.width;
    return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${s})`;
  }

  function open(img: HTMLImageElement) {
    if (dialog.open) return;
    source = img;
    closing = false;
    // Same file, but let the browser pick the largest candidate for the screen.
    big.srcset = img.srcset;
    big.sizes = "92vw";
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    big.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
    dialog.showModal();
    img.style.visibility = "hidden";
    anim?.cancel();
    if (reduced.matches) {
      anim = big.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      return;
    }
    anim = big.animate([{ transform: toThumb(img), borderRadius: "10px" }, { transform: "none", borderRadius: "6px" }], {
      duration: 320,
      easing: EASE,
    });
  }

  function close() {
    if (!source || closing) return;
    closing = true;
    const img = source;
    const done = () => {
      dialog.classList.remove("lb-leaving");
      // Visible again first, so the dialog can hand focus back to it.
      img.style.visibility = "";
      dialog.close();
      source = null;
      closing = false;
    };
    dialog.classList.add("lb-leaving");
    // Start from where it is now, even halfway through opening.
    const now = getComputedStyle(big).transform;
    anim?.cancel();
    if (reduced.matches) {
      anim = big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" });
    } else {
      anim = big.animate(
        [{ transform: now === "none" ? "none" : now }, { transform: toThumb(img), borderRadius: "10px" }],
        { duration: 260, easing: EASE, fill: "forwards" },
      );
    }
    anim.finished.then(done, done);
  }

  thumbs.forEach((img) => {
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `Enlarge: ${img.alt}`);
    img.addEventListener("click", () => open(img));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(img);
      }
    });
  });

  // Anywhere closes it: the image, the backdrop, the button.
  dialog.addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
}
