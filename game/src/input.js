// Keyboard + mouse controls. Mouse position banks and pitches the Skylark.
export function makeInput(canvas, hooks) {
  const keys = new Set(); let mouse = null;
  addEventListener("keydown", e => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    hooks.key(e.key.toLowerCase());
  });
  addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener("mousemove", e => {
    const r = canvas.getBoundingClientRect();
    mouse = { x: (e.clientX - r.left) / r.width * 2 - 1,
              y: (e.clientY - r.top) / r.height * 2 - 1 };
  });
  canvas.addEventListener("mouseleave", () => mouse = null);
  canvas.addEventListener("click", () => hooks.click());
  return {
    read() {
      const k = c => keys.has(c) ? 1 : 0;
      let roll = k("d") + k("arrowright") - k("a") - k("arrowleft");
      let pitch = k("arrowup") - k("arrowdown");
      if (mouse && Math.abs(mouse.x) > 0.12) roll += mouse.x * 0.9;
      if (mouse && Math.abs(mouse.y) > 0.18) pitch += -mouse.y * 0.7;
      return {
        roll: Math.max(-1, Math.min(1, roll)),
        pitch: Math.max(-1, Math.min(1, pitch)),
        rudder: k("e") - k("q"),
        throttle: k("w") + k("shift") - k("s") - k("control"),
        brake: keys.has("b"),
      };
    },
  };
}
