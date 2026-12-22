/*
  Hero title: the first word swaps between "Monetization" and "Growth" every few seconds. The old
  word lifts out, the new one rises in, and the slot glides to the new word's width so
  "engineer" stays right behind it. Off with reduced motion, paused while the tab is hidden.
*/

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const EVERY = 3200;

export function initRoleSwap(slot: HTMLElement | null) {
  if (!slot) return;
  const words = (slot.dataset.words || "").split("|").filter(Boolean);
  if (words.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let i = 0;
  let timer = 0;

  function swap() {
    i = (i + 1) % words.length;
    const old = slot!.querySelector<HTMLElement>(".role-tok:not(.out)");
    const w0 = slot!.getBoundingClientRect().width;

    const next = document.createElement("span");
    next.className = "role-tok";
    next.textContent = words[i];
    // The old word leaves the flow, so the slot measures the new one.
    old?.classList.add("out");
    slot!.append(next);
    const w1 = slot!.getBoundingClientRect().width;

    slot!.getAnimations().forEach((a) => a.cancel());
    slot!.animate([{ width: `${w0}px` }, { width: `${w1}px` }], { duration: 320, easing: EASE });

    if (old) {
      old
        .animate(
          [
            { transform: "translateY(0)", opacity: 1, filter: "blur(0px)" },
            { transform: "translateY(-0.4em)", opacity: 0, filter: "blur(3px)" },
          ],
          { duration: 220, easing: EASE, fill: "forwards" },
        )
        .finished.then(() => old.remove())
        .catch(() => old.remove());
    }
    next.animate(
      [
        { transform: "translateY(0.4em)", opacity: 0, filter: "blur(3px)" },
        { transform: "translateY(0)", opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 360, delay: 40, easing: EASE, fill: "backwards" },
    );
  }

  function tick() {
    if (!document.hidden) swap();
    timer = window.setTimeout(tick, EVERY);
  }

  timer = window.setTimeout(tick, EVERY);
  // Back on the tab: wait a full beat before the next swap, so it isn't caught mid-way.
  document.addEventListener("visibilitychange", () => {
    clearTimeout(timer);
    if (!document.hidden) timer = window.setTimeout(tick, EVERY);
  });
}
