/*
  "Need me anyway?" letter: a draft email with three optional blanks.
  Every change is a text transition: words resolve in place, and words that are
  added or removed open or close their own space so the sentence keeps flowing.
  Nothing is required: each blank has "Not sure" and can be skipped, and the
  email can be sent at any time.
*/

const EMAIL = "matthieu.caron.pro@gmail.com";
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

type Opt = { id: string; label: string; phrase: string };
const UNSURE = "unsure";
const SKILLS: Opt[] = [
  { id: "funnels", label: "Funnels", phrase: "funnels" },
  { id: "payments", label: "Payments", phrase: "payments" },
  { id: "subscriptions", label: "Subscriptions", phrase: "subscriptions" },
  { id: "tracking", label: "Tracking", phrase: "tracking" },
  { id: "ab", label: "A/B tests", phrase: "A/B tests" },
  { id: "webtoapp", label: "Web-to-app", phrase: "web-to-app" },
  { id: "nextjs", label: "Next.js", phrase: "Next.js" },
  { id: "frontend", label: "Frontend", phrase: "frontend" },
  { id: "ds", label: "Design systems", phrase: "design systems" },
  { id: UNSURE, label: "Not sure", phrase: "whatever fits" },
];
const SCOPES: Opt[] = [
  { id: "fulltime", label: "Full-time role", phrase: "a full-time role" },
  { id: "freelance", label: "Freelance mission", phrase: "a freelance mission" },
  { id: "audit", label: "Audit", phrase: "an audit" },
  { id: UNSURE, label: "Not sure", phrase: "whatever makes sense" },
];
const DURATIONS: Opt[] = [
  { id: "weeks", label: "A few weeks", phrase: "a few weeks" },
  { id: "1-3", label: "1–3 months", phrase: "1–3 months" },
  { id: "3-6", label: "3–6 months", phrase: "3–6 months" },
  { id: "long", label: "Long term", phrase: "the long term" },
  { id: UNSURE, label: "Not sure", phrase: "however long it takes" },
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
const LEAD = { work: "Hi Matthieu, I’m thinking of you", other: "Hi Matthieu, this one isn’t about work" };
const SUBJECT = { work: "Thinking of you", other: "Hello" };

/* ---------- motion primitives ---------- */

function fx(el: Element, frames: Keyframe[], o: { duration: number; delay?: number; fill?: FillMode }) {
  const r = reduced.matches;
  const layout = "height" in frames[0] || "maxWidth" in frames[0];
  const f = r && !layout ? frames.map((k) => ({ opacity: k.opacity ?? 1 })) : frames;
  return el.animate(f, {
    easing: EASE,
    fill: o.fill,
    duration: r ? Math.min(o.duration, 160) : o.duration,
    delay: r ? 0 : o.delay || 0,
  });
}

const blurIn = (el: Element, delay = 0, duration = 420, rise = 4) =>
  fx(
    el,
    [
      { opacity: 0, filter: "blur(6px)", transform: `translateY(${rise}px)` },
      { opacity: 1, filter: "blur(0px)", transform: "none" },
    ],
    { duration, delay, fill: "backwards" },
  );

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

function morphHeight(el: HTMLElement, mutate: () => void) {
  const h0 = el.offsetHeight;
  mutate();
  const h1 = el.offsetHeight;
  const d = Math.abs(h1 - h0);
  if (d > 1) {
    fx(el, [{ height: `${h0}px` }, { height: `${h1}px` }], { duration: Math.min(320, Math.max(180, d * 1.2)) });
  }
}

/** Crossfade a block: the old layer blurs out, the new one's children resolve in a short wave. */
function swapBlock(el: HTMLElement, nodes: Node[], start?: number) {
  el.classList.add("swap");
  el.querySelectorAll(":scope > .layer.leaving").forEach((n) => n.remove());
  const old = el.querySelector<HTMLElement>(":scope > .layer");
  const layer = document.createElement("div");
  layer.className = "layer";
  layer.append(...nodes);
  if (old) {
    old.classList.add("leaving");
    old.inert = true;
    blurOut(old).finished.then(() => morphHeight(el, () => old.remove()));
  }
  el.append(layer);
  const parts = [...layer.querySelectorAll<HTMLElement>(".tag, .btn-primary, .btn-ghost, [data-unit]")];
  const d = wave(start ?? (old ? 90 : 0), parts.length, 30, 0.84, 6);
  parts.forEach((p, i) => blurIn(p, d[i], 380, 3));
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

/**
 * Rewrite the words inside an inline element. Kept words stay put; new words grow
 * into place and removed words close their gap, each taking one neighbouring space
 * along, so the line reflows smoothly instead of jumping.
 */
function morphWords(el: HTMLElement, text: string) {
  el.querySelectorAll<HTMLElement>(".tok").forEach((t) => t.getAnimations().forEach((a) => a.finish()));
  el.querySelectorAll(".tok.leaving").forEach((t) => t.remove());

  const oldSpans = [...el.querySelectorAll<HTMLElement>(":scope > .tok")];
  const next = tokenize(text);
  const ops = diff(
    oldSpans.map((s) => s.textContent || ""),
    next,
  );
  const entries = ops.map((o) => ({ op: o.op, span: o.op === "ins" ? tokSpan(next[o.b!]) : oldSpans[o.a!] }));
  const delWidth = new Map<HTMLElement, number>();
  entries.forEach((e) => e.op === "del" && delWidth.set(e.span, e.span.getBoundingClientRect().width));

  el.replaceChildren();
  const spaces: (Text | null)[] = [];
  entries.forEach((e, i) => {
    let sp: Text | null = null;
    if (i > 0 && !PUNCT.test(e.span.textContent || "")) {
      sp = document.createTextNode(" ");
      el.append(sp);
    }
    spaces.push(sp);
    el.append(e.span);
  });
  spaces.push(null);

  const sw = spaceWidth(el);
  const taken = new Set<Text>();
  entries.forEach((e, i) => {
    if (e.op === "keep") return;
    let side: "marginLeft" | "marginRight" | null = null;
    let own: Text | null = null;
    if (spaces[i] && !taken.has(spaces[i]!)) [side, own] = ["marginLeft", spaces[i]];
    else if (spaces[i + 1] && !taken.has(spaces[i + 1]!)) [side, own] = ["marginRight", spaces[i + 1]];
    if (own) taken.add(own);

    const s = e.span;
    s.classList.add("moving");
    const shut: Keyframe = { maxWidth: "0px", opacity: 0, filter: "blur(4px)" };
    if (side) shut[side] = `${-sw}px`;

    if (e.op === "ins") {
      const w = s.getBoundingClientRect().width;
      const open: Keyframe = { maxWidth: `${w}px`, opacity: 1, filter: "blur(0px)" };
      if (side) open[side] = "0px";
      fx(s, [shut, open], { duration: 380, delay: i > 0 ? 40 : 0, fill: "backwards" })
        .finished.then(() => s.classList.remove("moving"))
        .catch(() => {});
    } else {
      s.classList.add("leaving");
      const open: Keyframe = { maxWidth: `${delWidth.get(s)}px`, opacity: 1, filter: "blur(0px)" };
      if (side) open[side] = "0px";
      fx(s, [open, shut], { duration: 260, fill: "forwards" })
        .finished.then(() => {
          s.remove();
          own?.remove();
        })
        .catch(() => {});
    }
  });
}

/** Replace a whole paragraph: old words blur out in place, new ones resolve word by word. */
function swapText(el: HTMLElement, html: string) {
  el.classList.add("swap");
  el.querySelectorAll(":scope > .layer.leaving").forEach((n) => n.remove());
  const old = el.querySelector<HTMLElement>(":scope > .layer");
  const layer = document.createElement("span");
  layer.className = "layer";
  layer.innerHTML = html;
  if (old) {
    old.classList.add("leaving");
    old.inert = true;
    old.setAttribute("aria-hidden", "true");
    blurOut(old).finished.then(() => morphHeight(el, () => old.remove()));
  }
  el.append(layer);
  const words = [...layer.querySelectorAll<HTMLElement>(".tok")].filter((w) => !w.closest("[hidden]"));
  const d = wave(old ? 70 : 0, words.length);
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

  const S = { work: true, skills: [] as string[], scope: "", duration: "" };
  let active: Slot | null = null;
  let timer = 0;
  let done = false;
  let clauseAnims: Animation[] = [];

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
    const lines = ["Hi Matthieu,", ""];
    if (S.work) {
      const parts = [
        value("skills") && `for ${value("skills")}`,
        value("scope") && `as ${value("scope")}`,
        value("duration") && `for ${value("duration")}`,
      ].filter(Boolean);
      lines.push(`I'm thinking of you${parts.length ? ` ${parts.join(", ")}` : ""}.`, "", "A few words about the project:", "");
    }
    lines.push("", "", "Sent from matthieucaron.fr");
    const scope = find(SCOPES, S.scope);
    const subj = S.work
      ? `Thinking of you${scope && scope.id !== UNSURE ? `: ${scope.label.toLowerCase()}` : ""}`
      : SUBJECT.other;
    return { subject: subj, body: lines.join("\n") };
  }

  /* compose */

  const slotHTML = (s: Slot) =>
    `<span class="slot" role="button" tabindex="0" data-slot="${s}" data-filled="false" aria-expanded="false" aria-label="${PICKER_LABEL[s][0]}: ${PLACEHOLDER[s]}">${tokensHTML(PLACEHOLDER[s])}</span>`;

  function compose() {
    swapText(
      text,
      `<span class="lead">${tokensHTML(S.work ? LEAD.work : LEAD.other)}</span><span class="clause"${S.work ? "" : " hidden"} data-shown="${S.work}"> ${tokensHTML("for")} ${slotHTML("skills")}${tokensHTML(", as")} ${slotHTML("scope")}${tokensHTML(", for")} ${slotHTML("duration")}</span>${tokensHTML(".")}`,
    );
    subject.innerHTML = tokensHTML(S.work ? SUBJECT.work : SUBJECT.other);
  }

  function refresh(s: Slot) {
    const el = live(`[data-slot="${s}"]`);
    const v = value(s);
    el.dataset.filled = String(!!v);
    el.setAttribute("aria-label", `${PICKER_LABEL[s][0]}: ${v || PLACEHOLDER[s]}`);
    morphWords(el, v || PLACEHOLDER[s]);
  }

  /** Show or hide the work clause: its words grow in one after the other, or all close at once. */
  function setClause(show: boolean) {
    const clause = live(".clause");
    if (!clause || (clause.dataset.shown === "true") === show) return;
    clause.dataset.shown = String(show);
    clauseAnims.forEach((a) => a.cancel());
    clauseAnims = [];
    clause.hidden = false;

    const sw = spaceWidth(text);
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    const toks = [...clause.querySelectorAll<HTMLElement>(".tok")];
    const d = wave(60, toks.length, 22, 0.9, 5);

    toks.forEach((t, i) => {
      const prev = nodes[nodes.indexOf(t.firstChild as Text) - 1];
      const eats = prev && /^\s+$/.test(prev.data);
      const w = t.getBoundingClientRect().width;
      const shut = { maxWidth: "0px", opacity: 0, filter: "blur(4px)", marginLeft: eats ? `${-sw}px` : "0px" };
      const open = { maxWidth: `${w}px`, opacity: 1, filter: "blur(0px)", marginLeft: "0px" };
      t.classList.add("moving");
      clauseAnims.push(
        show
          ? fx(t, [shut, open], { duration: 420, delay: d[i], fill: "backwards" })
          : fx(t, [open, shut], { duration: 280, fill: "forwards" }),
      );
    });
    const mine = clauseAnims;
    Promise.all(mine.map((a) => a.finished))
      .then(() => {
        if (mine !== clauseAnims) return;
        toks.forEach((t) => t.classList.remove("moving"));
        if (!show) clause.hidden = true;
        mine.forEach((a) => a.cancel());
        clauseAnims = [];
      })
      .catch(() => {});
  }

  function setWork(work: boolean) {
    if (S.work === work) return;
    S.work = work;
    open(null);
    morphWords(live(".lead"), work ? LEAD.work : LEAD.other);
    morphWords(subject, work ? SUBJECT.work : SUBJECT.other);
    setClause(work);
    setActions();
    if (work) timer = window.setTimeout(() => open(firstEmpty()), 520);
  }

  function setActions() {
    swapBlock(actions, [
      h(
        `<div class="hl-row"><button type="button" class="btn-primary" data-send>Send by email</button><button type="button" class="btn-ghost" data-copy>Copy text</button><span class="hl-spacer"></span><button type="button" class="btn-ghost hl-switch" data-work="${!S.work}">${S.work ? "Not about work?" : "It’s about work"}</button></div>`,
      ),
      h(`<p class="hl-note" data-unit>${S.work ? "Fill in what you know, skip the rest. Nothing is required." : "Say whatever you like in the email."}</p>`),
    ]);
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
          ? `<button type="button" class="${cls}" data-id="${o.id}" aria-pressed="${isOn(o.id)}">${ICON}<span>${o.label}</span></button>`
          : `<button type="button" class="${cls}" data-id="${o.id}" role="radio" aria-checked="${isOn(o.id)}"><span>${o.label}</span></button>`;
      })
      .join("");
    return g;
  }

  const nextEmpty = (from: Slot): Slot | null => ORDER.slice(ORDER.indexOf(from) + 1).find((s) => !value(s)) || null;
  const firstEmpty = (): Slot | null => ORDER.find((s) => !value(s)) || null;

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
      `<div class="hl-row hl-row-tight"><button type="button" class="btn-ghost" data-move>${later ? (s === "skills" ? "Next" : "Skip") : "Done"} <kbd>↵</kbd></button></div>`,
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
    if (next) timer = window.setTimeout(() => open(nextEmpty(s)), 420);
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
        `<div class="hl-row"><button type="button" class="btn-ghost" data-copy>Nothing opened? Copy the text</button><button type="button" class="btn-ghost" data-restart>Start over</button>${opts.onClose ? `<button type="button" class="btn-ghost" data-close>Close</button>` : ""}</div>`,
      ),
    ]);
  }

  async function copy(btn: HTMLElement) {
    const { subject: subj, body } = email();
    const label = btn.textContent || "Copy text";
    let msg = "Copied";
    try {
      await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subj}\n\n${body}`);
    } catch {
      msg = "Copy failed";
    }
    btn.textContent = msg;
    blurIn(btn, 0, 300, 0);
    setTimeout(() => {
      btn.textContent = label;
      blurIn(btn, 0, 300, 0);
    }, 1600);
  }

  function restart() {
    Object.assign(S, { work: true, skills: [], scope: "", duration: "" });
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
    const sw = t.closest<HTMLElement>("[data-work]");
    if (sw) return setWork(sw.dataset.work === "true");
    if (t.closest("[data-send]")) return send();
    if (t.closest("[data-copy]")) return void copy(t.closest<HTMLElement>("[data-copy]")!);
    if (t.closest("[data-restart]")) return restart();
    if (t.closest("[data-close]")) return opts.onClose?.();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement;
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

  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey, true);

  compose();
  setActions();
  timer = window.setTimeout(() => open("skills"), 360);

  return {
    destroy() {
      clearTimeout(timer);
      root.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey, true);
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      [text, subject, picker, actions].forEach((el) => el.replaceChildren());
    },
  };
}
