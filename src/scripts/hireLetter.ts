/*
  "Need me anyway?" letter: a draft email with three optional blanks.
  Every change is a text transition: words resolve in place, and words that are
  added or removed open or close their own space so the sentence keeps flowing.
  Nothing is required: each blank has "Not sure yet" and can be skipped, and the
  email can be sent at any time.
*/

const EMAIL = "matthieu.caron.pro@gmail.com";
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

type Opt = { id: string; label: string; phrase: string };
const UNSURE = "unsure";
const SKILLS: Opt[] = [
  { id: "growth", label: "Growth engineering", phrase: "growth engineering" },
  { id: "funnels", label: "Funnels", phrase: "funnels" },
  { id: "payments", label: "Payments & subscriptions", phrase: "payments & subscriptions" },
  { id: "ab", label: "A/B tests & tracking", phrase: "A/B tests & tracking" },
  { id: "webtoapp", label: "Web-to-app", phrase: "web-to-app" },
  { id: "frontend", label: "Frontend", phrase: "frontend" },
  { id: "ds", label: "Design systems", phrase: "design systems" },
  { id: UNSURE, label: "Not sure yet", phrase: "something, not sure what yet" },
];
const SCOPES: Opt[] = [
  { id: "freelance", label: "Freelance mission", phrase: "a freelance mission" },
  { id: "audit", label: "Audit", phrase: "an audit" },
  // Not open to new roles right now (see the home status), so a role is framed as later.
  { id: "future", label: "Future role", phrase: "a future hire" },
  { id: UNSURE, label: "Not sure yet", phrase: "a format to figure out" },
];
const DURATIONS: Opt[] = [
  { id: "weeks", label: "A few weeks", phrase: "a few weeks" },
  { id: "1-3", label: "1–3 months", phrase: "1–3 months" },
  { id: "3-6", label: "3–6 months", phrase: "3–6 months" },
  { id: "long", label: "Long term", phrase: "the long term" },
  { id: UNSURE, label: "Not sure yet", phrase: "a timeline to define together" },
];

type Slot = "skills" | "scope" | "duration";
const ORDER: Slot[] = ["skills", "scope", "duration"];
const PLACEHOLDER: Record<Slot, string> = {
  skills: "which skills",
  scope: "what scope",
  duration: "how long",
};
const PICKER_LABEL: Record<Slot, [string, string]> = {
  skills: ["Skills", "pick as many as fit"],
  scope: ["Scope", "one is enough"],
  duration: ["Duration", "a rough idea works"],
};

/* ---------- motion primitives ---------- */

function fx(el: Element, frames: Keyframe[], o: { duration: number; delay?: number; fill?: FillMode; easing?: string }) {
  const r = reduced.matches;
  // Reduced motion: keep the fades, drop movement, blur and reflow (layout snaps into place).
  const f = r ? frames.map((k) => ({ opacity: k.opacity ?? 1 })) : frames;
  return el.animate(f, {
    easing: o.easing || EASE,
    fill: o.fill,
    duration: r ? Math.min(o.duration, 160) : o.duration,
    delay: r ? 0 : o.delay || 0,
  });
}

// Words are inline, where transform doesn't apply, so they rise with relative `top` (no layout).
const blurIn = (el: Element, delay = 0, duration = 360, rise = 4) => {
  const word = el.classList.contains("tok");
  return fx(
    el,
    [
      { opacity: 0, filter: "blur(6px)", ...(word ? { top: `${rise}px` } : { transform: `translateY(${rise}px)` }) },
      { opacity: 1, filter: "blur(0px)", ...(word ? { top: "0px" } : { transform: "none" }) },
    ],
    { duration, delay, fill: "backwards" },
  );
};

const blurOut = (el: Element, duration = 170) =>
  fx(
    el,
    [
      { opacity: 1, filter: "blur(0px)" },
      { opacity: 0, filter: "blur(6px)" },
    ],
    { duration, fill: "forwards" },
  );

/** Delays that shrink as the group goes on: a wave, not a metronome. */
function wave(start: number, n: number, first = 26, decay = 0.88, min = 5) {
  const out: number[] = [];
  let t = start;
  let g = first;
  for (let i = 0; i < n; i++) {
    out.push(t);
    t += g;
    g = Math.max(min, g * decay);
  }
  return out;
}

/**
 * Swap the content of a block and glide its height to the new size at the same time,
 * so what sits below (the Send row) moves smoothly instead of jumping when the
 * picker opens, or waiting for the fade before snapping up when it closes.
 */
function replaceIn(el: HTMLElement, layer: HTMLElement) {
  el.classList.add("swap");
  // Start from the height it has right now, even mid-animation.
  const h0 = el.getBoundingClientRect().height;
  el.getAnimations().forEach((a) => a.cancel());
  const old = el.querySelector<HTMLElement>(":scope > .layer:not(.leaving)");
  if (old) {
    old.classList.add("leaving");
    old.inert = true;
    old.setAttribute("aria-hidden", "true");
    // Out of the flow right away: it fades in place while the block takes its new size.
    Object.assign(old.style, { position: "absolute", top: "0", left: "0", right: "0" });
    blurOut(old)
      .finished.then(() => old.remove())
      .catch(() => {});
  }
  el.append(layer);
  const h1 = el.getBoundingClientRect().height;
  const d = Math.abs(h1 - h0);
  if (d > 1 && !reduced.matches) {
    el.classList.add("resizing");
    // Whatever sits below wasn't touched, so it moves with an ease-in-out instead of lurching off.
    fx(el, [{ height: `${h0}px` }, { height: `${h1}px` }], {
      duration: Math.min(340, Math.max(240, d * 1.2)),
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
    })
      .finished.then(() => el.classList.remove("resizing"))
      .catch(() => {});
  }
  return old;
}

/** Crossfade a block: the old layer blurs out, the new one's children resolve in a short wave. */
function swapBlock(el: HTMLElement, nodes: Node[], start?: number) {
  const layer = document.createElement("div");
  layer.className = "layer";
  layer.append(...nodes);
  // Layers already on their way out keep fading from where they are.
  const old = replaceIn(el, layer);
  const parts = [...layer.querySelectorAll<HTMLElement>(".tag, .btn-primary, .btn-ghost, [data-unit]")];
  // Opened several times per visit: keep the whole group under ~400ms.
  const d = wave(start ?? (old ? 60 : 0), parts.length, 18, 0.8, 5);
  parts.forEach((p, i) => blurIn(p, d[i], 240, 3));
  return layer;
}

/* ---------- words ---------- */

const PUNCT = /^[,.;:!?]$/;
const tokenize = (s: string) => s.match(/[^\s,;:!?]+|[,;:!?]/g) || [];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function tokensHTML(text: string) {
  return tokenize(text)
    .map((t, i) => `${i && !PUNCT.test(t) ? " " : ""}<span class="tok">${esc(t)}</span>`)
    .join("");
}

function tokSpan(t: string) {
  const s = document.createElement("span");
  s.className = "tok";
  s.textContent = t;
  return s;
}

function spaceWidth(el: HTMLElement) {
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
  probe.textContent = "a a";
  el.append(probe);
  const w1 = probe.getBoundingClientRect().width;
  probe.textContent = "aa";
  const w2 = probe.getBoundingClientRect().width;
  probe.remove();
  return w1 - w2;
}

type Op = { op: "keep" | "del" | "ins"; a?: number; b?: number };
function diff(a: string[], b: string[]): Op[] {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) ops.push({ op: "keep", a: i++, b: j++ });
    else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ op: "del", a: i++ });
    else ops.push({ op: "ins", b: j++ });
  }
  while (i < m) ops.push({ op: "del", a: i++ });
  while (j < n) ops.push({ op: "ins", b: j++ });
  return ops;
}

type Side = "marginLeft" | "marginRight";

/** Where a word is right now, mid-animation included, so the next move starts from there. */
function current(s: HTMLElement): Keyframe {
  const cs = getComputedStyle(s);
  return {
    maxWidth: cs.maxWidth === "none" ? `${s.getBoundingClientRect().width}px` : cs.maxWidth,
    opacity: cs.opacity,
    filter: cs.filter === "none" ? "blur(0px)" : cs.filter,
    marginLeft: cs.marginLeft,
    marginRight: cs.marginRight,
  };
}

/** A leaving word takes the spaces it was closing along, so nothing jumps when it's removed. */
function dropWord(s: HTMLElement) {
  const sides = (s.dataset.side || "").split(" ");
  const sibs = [sides.includes("marginLeft") && s.previousSibling, sides.includes("marginRight") && s.nextSibling];
  for (const sib of sibs) if (sib && sib.nodeType === Node.TEXT_NODE && !sib.textContent!.trim()) sib.remove();
  s.remove();
}

/**
 * Rewrite the words inside an inline element. Kept words stay put; new words grow
 * into place and removed words close their gap, taking the spaces that go with them,
 * so the line reflows smoothly instead of jumping. Interruptible: every move starts
 * from where the word is now, and a word on its way out comes back if needed.
 */
function morphWords(el: HTMLElement, text: string) {
  const olds = [...el.querySelectorAll<HTMLElement>(":scope > .tok")];
  const next = tokenize(text);
  const ops = diff(
    olds.map((s) => s.textContent || ""),
    next,
  );
  type Entry = { op: "keep" | "revive" | "del" | "gone" | "ins"; span: HTMLElement; from?: Keyframe };
  const entries: Entry[] = ops.map((o) => {
    if (o.op === "ins") return { op: "ins", span: tokSpan(next[o.b!]) };
    const span = olds[o.a!];
    const leaving = span.classList.contains("leaving");
    if (o.op === "keep") return { op: leaving ? "revive" : "keep", span, from: leaving ? current(span) : undefined };
    return { op: leaving ? "gone" : "del", span, from: current(span) };
  });

  // A space shows only before a word (not punctuation) that has another word before it.
  // Compare before and after the change: a space that goes is closed by the leaving word
  // next to it, one that appears is opened by the new word next to it.
  const was = (e: Entry) => e.op !== "ins";
  const will = (e: Entry) => e.op === "keep" || e.op === "ins" || e.op === "revive";
  const word = (i: number) => !PUNCT.test(entries[i].span.textContent || "");
  const shown = (i: number, set: (e: Entry) => boolean) => word(i) && set(entries[i]) && entries.slice(0, i).some(set);
  const sides = entries.map(() => new Set<Side>());

  el.replaceChildren();
  entries.forEach((e, i) => {
    const before = shown(i, was);
    const after = shown(i, will);
    if (before || after) {
      el.append(" ");
      if (before !== after) {
        const owner = (before ? will : was)(e) ? i - 1 : i;
        sides[owner].add(owner === i ? "marginLeft" : "marginRight");
      }
    }
    el.append(e.span);
  });

  const sw = spaceWidth(el);
  // Width and look are two animations. Every word's width (and the space it opens or closes)
  // glides on the same curve and clock, so the line's total length goes straight from old to
  // new and never dips in between: no word hops to the line above and back. The look (fade,
  // blur) keeps its own pace: quicker out than in.
  const GLIDE = 260;
  const LAYOUT = ["maxWidth", "marginLeft", "marginRight"];
  const LOOK = ["opacity", "filter"];
  const part = (k: Keyframe, keys: string[]) => Object.fromEntries(keys.filter((x) => x in k).map((x) => [x, k[x]])) as Keyframe;
  entries.forEach((e, i) => {
    if (e.op === "keep") return;
    const s = e.span;
    const side = [...sides[i]].sort().join(" ");
    // Already closing exactly these spaces: let it finish.
    if (e.op === "gone" && s.dataset.side === side) return;
    s.dataset.side = side;
    s.getAnimations().forEach((a) => a.cancel());
    s.classList.add("moving");
    const shut: Keyframe = { maxWidth: "0px", opacity: 0, filter: "blur(4px)", marginLeft: "0px", marginRight: "0px" };
    for (const k of sides[i]) shut[k] = `${-sw}px`;

    if (e.op === "del" || e.op === "gone") {
      s.classList.add("leaving");
      fx(s, [part(e.from!, LAYOUT), part(shut, LAYOUT)], { duration: GLIDE, fill: "forwards" })
        .finished.then(() => dropWord(s))
        .catch(() => {});
      fx(s, [part(e.from!, LOOK), part(shut, LOOK)], { duration: 180, fill: "forwards" });
      return;
    }
    s.classList.remove("leaving");
    const open: Keyframe = {
      maxWidth: `${s.getBoundingClientRect().width}px`,
      opacity: 1,
      filter: "blur(0px)",
      marginLeft: "0px",
      marginRight: "0px",
    };
    const from = e.from ?? shut;
    fx(s, [part(from, LAYOUT), part(open, LAYOUT)], { duration: GLIDE, fill: "backwards" })
      .finished.then(() => s.classList.remove("moving"))
      .catch(() => {});
    fx(s, [part(from, LOOK), part(open, LOOK)], { duration: 300, fill: "backwards" });
  });
}

/** Replace a whole paragraph: old words blur out in place, new ones resolve word by word. */
function swapText(el: HTMLElement, html: string) {
  const layer = document.createElement("span");
  layer.className = "layer";
  layer.innerHTML = html;
  const old = replaceIn(el, layer);
  const words = [...layer.querySelectorAll<HTMLElement>(".tok")].filter((w) => !w.closest("[hidden]"));
  const d = wave(old ? 70 : 0, words.length, 22);
  words.forEach((w, i) => blurIn(w, d[i]));
  return layer;
}

/* ---------- building blocks ---------- */

const ICON = `<svg class="tag-icon" viewBox="0 0 16 16" aria-hidden="true"><path class="i-plus" d="M8 3.5v9M3.5 8h9"/><path class="i-check" d="M3.5 8.5l3 3 6-7"/></svg>`;

const h = (html: string) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};

/* ---------- the letter ---------- */

export function mountLetter(root: HTMLElement, opts: { onClose?: () => void } = {}) {
  const text = root.querySelector<HTMLElement>(".hl-text")!;
  const subject = root.querySelector<HTMLElement>(".hl-subject")!;
  const picker = root.querySelector<HTMLElement>(".hl-picker")!;
  const actions = root.querySelector<HTMLElement>(".hl-actions")!;

  const S = { skills: [] as string[], scope: "", duration: "", subject: "" };
  let active: Slot | null = null;
  let timer = 0;
  let done = false;

  const find = (list: Opt[], id: string) => list.find((o) => o.id === id);
  const joinList = (w: string[]) => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} and ${w.at(-1)}`);
  const value = (s: Slot) =>
    s === "skills"
      ? joinList(SKILLS.filter((k) => S.skills.includes(k.id)).map((k) => k.phrase))
      : s === "scope"
        ? find(SCOPES, S.scope)?.phrase || ""
        : find(DURATIONS, S.duration)?.phrase || "";
  const live = (sel: string) => text.querySelector<HTMLElement>(`.layer:not(.leaving) ${sel}`)!;

  function email() {
    // Blanks left empty are simply left out of the email.
    const parts = [
      value("skills") && `for ${value("skills")}`,
      value("scope") && `as ${value("scope")}`,
      value("duration") && `for ${value("duration")}`,
    ].filter(Boolean);
    const lines = [
      "Hi Matthieu,",
      "",
      `I'm thinking of you${parts.length ? ` ${parts.join(", ")}` : ""}.`,
      "",
      "A few words about the project:",
      "",
      "",
      "",
      "Sent from matthieucaron.fr",
    ];
    return { subject: subjectText(), body: lines.join("\n") };
  }

  /* subject: follows the scope until the visitor writes their own */

  const autoSubject = () => {
    const scope = find(SCOPES, S.scope);
    return `Thinking of you${scope && scope.id !== UNSURE ? `: ${scope.label.toLowerCase()}` : ""}`;
  };
  const subjectText = () => S.subject || autoSubject();
  // Edit mode: the subject is a button-like line of text until asked, then a field. At rest the
  // overlay's drawn cursor highlights it with its pencil as one control; while editing, the
  // system I-beam takes over (cursor-craft gives fields back to the system cursor).
  const editing = () => subject.isContentEditable;
  const editBox = subject.parentElement!;
  const restLabel = () => subject.setAttribute("aria-label", `Subject: ${subjectText()}. Edit`);

  function caretAt(x: number, y: number) {
    const d = document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
      caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    };
    // The standard one first; caretRangeFromPoint for Safari.
    const p = d.caretPositionFromPoint?.(x, y);
    let r: Range | null = null;
    if (p) {
      r = document.createRange();
      r.setStart(p.offsetNode, p.offset);
    } else r = d.caretRangeFromPoint?.(x, y) || null;
    return r && subject.contains(r.startContainer) ? r : null;
  }

  /** Open edit mode: the caret where the click was, or the whole subject selected to rewrite it. */
  function enterEdit(at?: { x: number; y: number }) {
    if (editing()) return;
    subject.contentEditable = "plaintext-only";
    if (subject.contentEditable !== "plaintext-only") subject.contentEditable = "true";
    subject.setAttribute("role", "textbox");
    subject.setAttribute("aria-label", "Subject");
    editBox.dataset.cursor = "system";
    subject.focus({ preventScroll: true });
    const sel = getSelection();
    const r = at && caretAt(at.x, at.y);
    if (sel && r) {
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    } else sel?.selectAllChildren(subject);
  }

  function exitEdit() {
    subject.removeAttribute("contenteditable");
    subject.setAttribute("role", "button");
    editBox.dataset.cursor = "";
    restLabel();
  }

  function syncSubject() {
    subject.dataset.placeholder = autoSubject();
    if (!editing() && !S.subject) {
      swapSubject(autoSubject());
      restLabel();
    }
  }

  /**
   * The subject sits in a row that wraps, so its width doesn't glide (a growing word there made
   * the row wrap for a frame and the whole letter jump). It changes at once and its new words
   * resolve in place.
   */
  function swapSubject(next: string) {
    const old = [...subject.querySelectorAll(".tok")].map((t) => t.textContent);
    subject.innerHTML = tokensHTML(next);
    const toks = [...subject.querySelectorAll<HTMLElement>(".tok")];
    let same = 0;
    while (same < toks.length && toks[same].textContent === old[same]) same++;
    const d = wave(0, toks.length - same, 22);
    toks.slice(same).forEach((t, i) => blurIn(t, d[i], 300, 2));
  }

  function commitSubject(keep: boolean) {
    const typed = (subject.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90);
    if (keep) S.subject = typed && typed !== autoSubject() ? typed : "";
    // Their own words go back exactly as typed (split on spaces only, punctuation stays put).
    subject.innerHTML = S.subject
      ? S.subject.split(" ").map((w) => `<span class="tok">${esc(w)}</span>`).join(" ")
      : tokensHTML(autoSubject());
  }

  /* compose */

  const slotHTML = (s: Slot) =>
    `<span class="slot" role="button" tabindex="0" data-slot="${s}" data-filled="false" aria-expanded="false" aria-label="${PICKER_LABEL[s][0]}: ${PLACEHOLDER[s]}">${tokensHTML(PLACEHOLDER[s])}</span>`;

  function compose() {
    swapText(
      text,
      `${tokensHTML("Hi Matthieu, I’m thinking of you for")} ${slotHTML("skills")}${tokensHTML(", as")} ${slotHTML("scope")}${tokensHTML(", for")} ${slotHTML("duration")}${tokensHTML(".")}`,
    );
    subject.innerHTML = tokensHTML(subjectText());
    subject.dataset.placeholder = autoSubject();
  }

  function refresh(s: Slot) {
    const el = live(`[data-slot="${s}"]`);
    const v = value(s);
    el.dataset.filled = String(!!v);
    el.setAttribute("aria-label", `${PICKER_LABEL[s][0]}: ${v || PLACEHOLDER[s]}`);
    morphWords(el, v || PLACEHOLDER[s]);
    if (s === "scope") syncSubject();
  }

  function setActions() {
    swapBlock(actions, [
      h(
        `<div class="hl-row"><button type="button" class="btn-primary" data-cursor-pad="3" data-send>Send by email</button><button type="button" class="btn-ghost" data-cursor-pad="6" data-copy>Copy text</button></div>`,
      ),
      note("Fill in what you know, skip the rest. Nothing is required."),
    ]);
  }

  // The note is a text swap target, so its words always sit in a layer.
  const note = (words: string, addr = false) =>
    h(`<p class="hl-note" data-unit><span class="layer">${tokensHTML(words)}${addr ? ` ${ADDR}` : ""}</span></p>`);
  const ADDR = `<button type="button" class="hl-addr" data-cursor-pad="4" data-copy-addr aria-label="Copy the address ${EMAIL}"><span class="tok">${EMAIL}</span></button>`;

  /** Once the text is on the clipboard, say where it goes. */
  function showAddress(ok: boolean) {
    const el = actions.querySelector<HTMLElement>(":scope > .layer:not(.leaving) .hl-note");
    const state = ok ? "copied" : "failed";
    if (!el || el.dataset.state === state) return;
    el.dataset.state = state;
    swapText(el, `${tokensHTML(ok ? "Now paste it into an email to" : "Couldn’t copy. Write to")} ${ADDR}`);
  }

  async function copyAddress(btn: HTMLElement) {
    let msg = "Address copied";
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      msg = "Select it to copy";
    }
    clearTimeout(Number(btn.dataset.timer));
    morphWords(btn, msg);
    btn.dataset.timer = String(window.setTimeout(() => morphWords(btn, EMAIL), 1600));
  }

  /* picker */

  function tags(list: Opt[], multi: boolean, isOn: (id: string) => boolean) {
    const g = document.createElement("div");
    g.className = "tags";
    g.dataset.group = "";
    g.setAttribute("role", multi ? "group" : "radiogroup");
    g.innerHTML = list
      .map((o) => {
        const cls = `tag${o.id === UNSURE ? " tag-unsure" : ""}`;
        return multi
          ? `<button type="button" class="${cls}" data-id="${o.id}" aria-pressed="${isOn(o.id)}">${ICON}<span>${esc(o.label)}</span></button>`
          : `<button type="button" class="${cls}" data-id="${o.id}" role="radio" aria-checked="${isOn(o.id)}"><span>${esc(o.label)}</span></button>`;
      })
      .join("");
    return g;
  }

  const nextEmpty = (from: Slot): Slot | null => ORDER.slice(ORDER.indexOf(from) + 1).find((s) => !value(s)) || null;

  function open(s: Slot | null) {
    clearTimeout(timer);
    if (s === active) return;
    active = s;
    text.querySelectorAll<HTMLElement>(".layer:not(.leaving) [data-slot]").forEach((el) =>
      el.setAttribute("aria-expanded", String(el.dataset.slot === s)),
    );
    if (!s) {
      swapBlock(picker, []);
      return;
    }
    const [name, help] = PICKER_LABEL[s];
    const label = h(`<p class="hl-label" data-unit><span>${name}</span><span class="hl-help">${help}</span></p>`);
    const later = nextEmpty(s);
    const move = h(
      `<div class="hl-row hl-row-tight"><button type="button" class="btn-ghost" data-cursor-pad="6" data-move>${later ? (s === "skills" ? "Next" : "Skip") : "Done"} <kbd>↵</kbd></button></div>`,
    );
    const g =
      s === "skills"
        ? tags(SKILLS, true, (id) => S.skills.includes(id))
        : tags(s === "scope" ? SCOPES : DURATIONS, false, (id) => (s === "scope" ? S.scope : S.duration) === id);
    swapBlock(picker, [label, g, move]);
  }

  function pick(id: string, btn: HTMLButtonElement) {
    if (!active) return;
    const group = btn.parentElement!;
    if (active === "skills") {
      // "Not sure" stands alone; picking a real skill clears it.
      if (id === UNSURE) S.skills = S.skills.includes(UNSURE) ? [] : [UNSURE];
      else {
        const rest = S.skills.filter((k) => k !== UNSURE);
        S.skills = rest.includes(id) ? rest.filter((k) => k !== id) : [...rest, id];
      }
      group.querySelectorAll<HTMLElement>(".tag").forEach((t) =>
        t.setAttribute("aria-pressed", String(S.skills.includes(t.dataset.id!))),
      );
      refresh("skills");
      return;
    }
    const s = active;
    const current = s === "scope" ? S.scope : S.duration;
    const next = current === id ? "" : id;
    if (s === "scope") S.scope = next;
    else S.duration = next;
    group.querySelectorAll(".tag").forEach((t) => t.setAttribute("aria-checked", String(next && t === btn)));
    refresh(s);
    // Let the blank settle before moving on.
    if (next) timer = window.setTimeout(() => open(nextEmpty(s)), 340);
  }

  /* send */

  function send() {
    const { subject: subj, body } = email();
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    timer = window.setTimeout(sent, 450);
  }

  function sent() {
    done = true;
    open(null);
    swapText(text, tokensHTML("Draft ready. It’s in your mail app: add a few words and hit send."));
    swapBlock(actions, [
      h(
        `<div class="hl-row"><button type="button" class="btn-ghost" data-cursor-pad="6" data-copy>Copy text</button><button type="button" class="btn-ghost" data-cursor-pad="6" data-restart>Start over</button>${opts.onClose ? `<button type="button" class="btn-ghost" data-cursor-pad="6" data-close>Close</button>` : ""}</div>`,
      ),
      note("Nothing opened? Copy the text and email it to", true),
    ]);
  }

  async function copy(btn: HTMLElement) {
    const { subject: subj, body } = email();
    // Remember the real label once, so a second click doesn't adopt "Copied" as the label.
    btn.dataset.label ??= btn.textContent || "Copy text";
    // Keep the width so the feedback doesn't push its neighbours around.
    if (!btn.style.minWidth) btn.style.minWidth = `${btn.getBoundingClientRect().width}px`;
    btn.style.textAlign = "left";
    let msg = "Copied";
    try {
      await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subj}\n\n${body}`);
    } catch {
      msg = "Copy failed";
    }
    showAddress(msg === "Copied");
    clearTimeout(Number(btn.dataset.timer));
    btn.textContent = msg;
    blurIn(btn, 0, 240, 0);
    btn.dataset.timer = String(
      window.setTimeout(() => {
        btn.textContent = btn.dataset.label!;
        blurIn(btn, 0, 240, 0);
      }, 1600),
    );
  }

  function restart() {
    Object.assign(S, { skills: [], scope: "", duration: "", subject: "" });
    done = false;
    active = null;
    compose();
    setActions();
    timer = window.setTimeout(() => open("skills"), 260);
  }

  /* events */

  const onClick = (e: Event) => {
    const t = e.target as HTMLElement;
    const slot = t.closest<HTMLElement>("[data-slot]");
    if (slot && !done) return open(active === slot.dataset.slot ? null : (slot.dataset.slot as Slot));
    const tag = t.closest<HTMLButtonElement>(".tag");
    if (tag) return pick(tag.dataset.id!, tag);
    if (t.closest("[data-move]")) return open(active ? nextEmpty(active) : null);
    if (t.closest("[data-send]")) return send();
    if (t.closest("[data-copy]")) return void copy(t.closest<HTMLElement>("[data-copy]")!);
    if (t.closest("[data-copy-addr]")) return void copyAddress(t.closest<HTMLElement>("[data-copy-addr]")!);
    if (t.closest("[data-edit-subject]")) return enterEdit();
    if (t.closest(".hl-subject") && !editing()) {
      const m = e as MouseEvent;
      return enterEdit(m.detail ? { x: m.clientX, y: m.clientY } : undefined);
    }
    if (t.closest("[data-restart]")) return restart();
    if (t.closest("[data-close]")) return opts.onClose?.();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // In an overlay that's fading out, keys belong to the page again.
    const dialog = root.closest("dialog");
    if (dialog && !dialog.matches(":modal")) return;
    const target = e.target as HTMLElement;
    // Typing a subject: keys are text, except Enter (done) and Escape (undo, keep the overlay).
    if (target === subject) {
      if (!editing()) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          enterEdit();
        }
        return;
      }
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") commitSubject(false);
        subject.blur();
      }
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && target.matches("[data-slot]")) {
      e.preventDefault();
      target.click();
      return;
    }
    if (/^[1-9]$/.test(e.key) || e.key === "0") {
      const group = picker.querySelector(".layer:not(.leaving) [data-group]");
      const i = e.key === "0" ? 9 : Number(e.key) - 1;
      group?.querySelectorAll<HTMLButtonElement>(".tag")[i]?.click();
      return;
    }
    if (e.key === "Enter" && !target.matches("button, a")) {
      const btn =
        picker.querySelector<HTMLElement>(".layer:not(.leaving) [data-move]") ||
        actions.querySelector<HTMLElement>(".layer:not(.leaving) [data-send]");
      btn?.click();
      return;
    }
    if (e.key === "Escape" && active) {
      e.preventDefault();
      e.stopPropagation();
      open(null);
    }
  };

  // The pencil means "rewrite it": edit mode on press, whole subject selected. Acting on
  // pointerdown (default prevented) keeps focus off the button, so nothing fights the edit.
  // Touch goes through click instead, where mobile browsers allow opening the keyboard.
  const onPencil = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !(e.target as HTMLElement).closest("[data-edit-subject]")) return;
    e.preventDefault();
    enterEdit();
  };
  const onSubjectBlur = () => {
    if (!editing()) return;
    commitSubject(true);
    exitEdit();
  };
  // Older engines without plaintext-only: keep pasted text plain.
  const onSubjectPaste = (e: ClipboardEvent) => {
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData?.getData("text/plain") || "").replace(/\s+/g, " "));
  };
  subject.addEventListener("blur", onSubjectBlur);
  subject.addEventListener("paste", onSubjectPaste);
  exitEdit();

  root.addEventListener("click", onClick);
  root.addEventListener("pointerdown", onPencil);
  document.addEventListener("keydown", onKey, true);

  compose();
  setActions();
  timer = window.setTimeout(() => open("skills"), 360);

  return {
    destroy() {
      clearTimeout(timer);
      root.removeEventListener("click", onClick);
      root.removeEventListener("pointerdown", onPencil);
      document.removeEventListener("keydown", onKey, true);
      subject.removeEventListener("blur", onSubjectBlur);
      subject.removeEventListener("paste", onSubjectPaste);
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      [text, subject, picker, actions].forEach((el) => el.replaceChildren());
    },
  };
}
