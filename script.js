const $ = s => document.querySelector(s);
const scene = $("#scene"), envArea = $("#envelopeArea"), intro = $(".intro"),
      fold = $("#foldSheet"), letter = $("#fullLetter"), hint = $("#hint"),
      dots = document.querySelectorAll(".progress i");
const panels = [".panel-one", ".panel-two", ".panel-three"].map($);

// زخارف الورد في زوايا الورق
const ORN = '<svg class="orn tl" aria-hidden="true"><use href="#sprig"/></svg><svg class="orn br" aria-hidden="true"><use href="#sprig"/></svg>';
document.querySelectorAll(".fold-panel,.full-letter").forEach(e => e.insertAdjacentHTML("beforeend", ORN));

// ظهور تدريجي لعناصر الرسالة الكاملة
letter.querySelectorAll(".rev").forEach((e, i) => e.style.setProperty("--i", i));

// بتلات تتساقط بهدوء
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const box = $(".petals");
  for (let i = 0; i < 16; i++) {
    const p = document.createElement("i"), s = 8 + Math.random() * 10;
    p.className = "petal";
    p.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;` +
      `animation-duration:${12 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;` +
      `--dx:${(Math.random() - .5) * 160}px`;
    box.appendChild(p);
  }
}

let stage = 0, busy = false;
const wait = ms => new Promise(r => setTimeout(r, ms));
const setDots = i => dots.forEach((d, k) => d.classList.toggle("active", k <= i));

function show(i) {
  panels[i].classList.add("show");
  setDots(i);
  setTimeout(() => panels[i].scrollIntoView({ behavior: "smooth", block: "center" }), 450);
}

async function tap() {
  if (busy || stage >= 4) return;
  busy = true;

  if (stage === 0) {                       // فتح المغلف
    scene.classList.add("opened");
    await wait(2000);
    intro.classList.add("gone");
    envArea.classList.add("gone");
    fold.style.display = "block";
    await wait(150);
    show(0);
    hint.textContent = "اذا بدك تكملي باقي الرسالة اضغطييي ولك";
    stage = 1;
  } else if (stage <= 2) {                 // الطيات
    show(stage);
    stage++;
  } else if (stage === 3) {                // فرد الرسالة كاملة
    panels.forEach(p => p.classList.remove("show"));
    await wait(1000);
    fold.style.display = "none";
    scene.classList.add("finished");
    letter.classList.add("visible");
    setDots(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
    stage = 4;
    setTimeout(startButterflies, 1500);
  }
  busy = false;
}

scene.addEventListener("click", tap);
scene.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); }
});

// فراشات حيّة: ترفرف ببطء على جوانب الورقة فقط، وتهرب من اللمس
function startButterflies() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const W = () => innerWidth, H = () => innerHeight;
  const size = () => Math.min(40, Math.max(28, W() * .05));
  const pad = () => Math.min(60, Math.max(28, W() * .06)) + 14;
  const minY = 30, maxY = () => H() - size() - 30;
  const randY = () => minY + Math.random() * Math.max(1, maxY() - minY);
  function zone(side) {
    const r = letter.getBoundingClientRect(), b = size();
    const tl = r.left + pad(), tr = r.right - pad();
    const lo = side ? Math.min(tr + 8, W() - b) : 0;
    const hi = side ? W() - b : Math.max(0, tl - b - 8);
    return { lo, hi: Math.max(lo, hi) };
  }
  const bs = [1, 0, 1].map((side, i) => {
    const el = document.createElement("div");
    el.className = "bfly";
    el.innerHTML = '<svg viewBox="0 0 40 30"><use href="#bf"/></svg>';
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("on"), 50);
    return { el, side, ay: randY(), ty: randY(), rest: 60 * i, ph: i * 2.1 + Math.random(),
             sp: .3 + Math.random() * .2, fast: 0, px: null, cx: 0, cy: 0 };
  });
  function frame(t) {
    for (const o of bs) {
      // المرساة: تنجرف ببطء للأعلى أو للأسفل ثم تقف وترفرف مكانها
      const dy = o.ty - o.ay;
      if (Math.abs(dy) < 3) {
        o.fast = 0;
        if (--o.rest <= 0) {
          o.ty = Math.max(minY, Math.min(maxY(), o.ay + (Math.random() - .5) * 420));
          o.rest = 90 + Math.random() * 200;
        }
      } else {
        o.ay += Math.sign(dy) * (o.fast ? 3.5 : o.sp) * Math.min(1, Math.abs(dy) / 40 + .3);
      }
      // الرفرفة: حركة ناعمة يمين ويسار وأعلى وأسفل حول المرساة
      const z = zone(o.side), cx = (z.lo + z.hi) / 2, A = (z.hi - z.lo) / 2;
      const x = cx + A * (.7 * Math.sin(t / 1100 + o.ph) + .3 * Math.sin(t / 640 + o.ph * 2));
      const y = o.ay + 14 * Math.sin(t / 430 + o.ph * 2) + 8 * Math.sin(t / 970 + o.ph);
      const vx = o.px === null ? 0 : x - o.px;
      o.px = x; o.cx = x; o.cy = y;
      o.el.style.transform = `translate(${x}px,${y}px) rotate(${Math.max(-30, Math.min(30, vx * 12))}deg)`;
    }
    requestAnimationFrame(frame);
  }
  const scare = e => {
    const b = size();
    for (const o of bs) {
      if (Math.hypot(e.clientX - (o.cx + b / 2), e.clientY - (o.cy + b / 2)) < 110) {
        let ty, n = 0;
        do { ty = randY(); } while (Math.abs(ty - e.clientY) < 220 && n++ < 8);
        if (Math.abs(ty - e.clientY) < 220) ty = e.clientY < H() / 2 ? maxY() : minY;
        o.ty = ty; o.fast = 1; o.rest = 40 + Math.random() * 60;
      }
    }
  };
  addEventListener("pointerdown", scare);
  addEventListener("pointermove", scare);
  requestAnimationFrame(frame);
}
