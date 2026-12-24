/** The mascot's behaviour (Yeti.astro): eyes on the pointer, a new pose at each tap. */
import { REACH } from "./poses";

const root = document.querySelector<HTMLElement>("[data-yeti]")!;
const button = root.querySelector("button")!;
const svg = root.querySelector("svg")!;
const poses = [...root.querySelectorAll<SVGGElement>("[data-pose]")];
let now = 0;

/** Both pupils move alike, or he would squint at a pointer between them. */
function look(event: PointerEvent) {
  const box = svg.getBoundingClientRect();
  if (!box.width) return;
  // His eyes are about 30% down the picture, just left of the middle.
  const x = event.clientX - (box.left + box.width * 0.48);
  const y = event.clientY - (box.top + box.height * 0.3);
  const far = Math.hypot(x, y) || 1;
  const reach = REACH * Math.min(1, far / (box.width / 3));
  svg.style.setProperty("--look-x", `${((x / far) * reach).toFixed(1)}px`);
  svg.style.setProperty("--look-y", `${((y / far) * reach).toFixed(1)}px`);
}
addEventListener("pointermove", look, { passive: true });
addEventListener("pointerdown", look, { passive: true });

function load() {
  for (const image of root.querySelectorAll<SVGImageElement>("image:not([href])")) image.setAttribute("href", image.dataset.src!);
}
button.addEventListener("pointerenter", load, { once: true });
button.addEventListener("focus", load, { once: true });

button.addEventListener("click", () => {
  load();
  poses[now].classList.remove("on");
  now = (now + 1) % poses.length;
  poses[now].classList.add("on");
  root.querySelector(".says")!.textContent = poses[now].dataset.says!;
  // Taken off and put back, with a layout between, so that each tap hops.
  button.classList.remove("hop");
  void button.offsetWidth;
  button.classList.add("hop");
});
