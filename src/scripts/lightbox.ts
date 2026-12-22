/*
  Lightbox for screenshots and screen recordings: a click opens one full size. It grows out of
  its thumbnail and shrinks back into it (shared element), so the eye never loses it.
  Interruptible: closing mid-opening reverses from wherever the media is.
*/

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

type Media = HTMLImageElement | HTMLVideoElement;

export function initLightbox(root: ParentNode = document) {
  const thumbs = [...root.querySelectorAll<Media>("[data-zoom] img, [data-zoom] video")];
  if (!thumbs.length) return;

  const dialog = document.createElement("dialog");
  dialog.className = "lb";
  dialog.setAttribute("aria-label", "Enlarged media");
  dialog.innerHTML = `<img class="lb-img" alt="" hidden /><video class="lb-img lb-video" muted loop playsinline hidden></video><button type="button" class="lb-close" aria-label="Close">Close <kbd>Esc</kbd></button>`;
  document.body.append(dialog);
  const bigImg = dialog.querySelector<HTMLImageElement>("img.lb-img")!;
  const bigVideo = dialog.querySelector<HTMLVideoElement>("video.lb-img")!;

  let big: Media = bigImg;
  let source: Media | null = null;
  let anim: Animation | null = null;
  let closing = false;

  const label = (m: Media) =>
    m.dataset.label || (m instanceof HTMLImageElement ? m.alt : m.getAttribute("aria-label") || "Video");

  /** Transform that puts the big media exactly over the thumbnail. */
  function toThumb(from: Media) {
    const a = from.getBoundingClientRect();
    const b = big.getBoundingClientRect();
    const s = a.width / b.width;
    return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${s})`;
  }

  function open(m: Media) {
    if (dialog.open) return;
    source = m;
    closing = false;
    if (m instanceof HTMLImageElement) {
      big = bigImg;
      // Same file, but let the browser pick the largest candidate for the screen.
      bigImg.srcset = m.srcset;
      bigImg.sizes = "92vw";
      bigImg.src = m.currentSrc || m.src;
      bigImg.alt = m.alt;
      bigImg.style.aspectRatio = `${m.naturalWidth} / ${m.naturalHeight}`;
      bigVideo.removeAttribute("src");
    } else {
      big = bigVideo;
      // Drop the last screenshot so it can never show behind the recording.
      bigImg.removeAttribute("srcset");
      bigImg.removeAttribute("src");
      bigVideo.src = m.currentSrc || m.src;
      bigVideo.setAttribute("aria-label", label(m));
      bigVideo.style.aspectRatio = getComputedStyle(m).aspectRatio;
      // Pick up where the thumbnail is, so it feels like the same video getting bigger.
      bigVideo.currentTime = m.currentTime;
      if (!reduced.matches) bigVideo.play().catch(() => {});
    }
    bigImg.hidden = big !== bigImg;
    bigVideo.hidden = big !== bigVideo;
    dialog.showModal();
    m.style.visibility = "hidden";
    anim?.cancel();
    if (reduced.matches) {
      anim = big.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      return;
    }
    anim = big.animate([{ transform: toThumb(m), borderRadius: "10px" }, { transform: "none", borderRadius: "6px" }], {
      duration: 320,
      easing: EASE,
    });
  }

  function close() {
    if (!source || closing) return;
    closing = true;
    const m = source;
    const done = () => {
      dialog.classList.remove("lb-leaving");
      // Visible again first, so the dialog can hand focus back to it.
      m.style.visibility = "";
      dialog.close();
      bigVideo.pause();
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
        [{ transform: now === "none" ? "none" : now }, { transform: toThumb(m), borderRadius: "10px" }],
        { duration: 260, easing: EASE, fill: "forwards" },
      );
    }
    anim.finished.then(done, done);
  }

  thumbs.forEach((m) => {
    m.dataset.label = label(m);
    m.tabIndex = 0;
    m.setAttribute("role", "button");
    m.setAttribute("aria-label", `Enlarge: ${label(m)}`);
    m.addEventListener("click", () => open(m));
    (m as HTMLElement).addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(m);
      }
    });
  });

  // Anywhere closes it: the media, the backdrop, the button.
  dialog.addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
}
