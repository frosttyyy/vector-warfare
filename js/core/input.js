// LAST LIGHT v0.3 — keyboard/mouse state
(function (LL) {
  const I = LL.Input = { keys: {}, mouse: { x: 0, y: 0, down: false }, pressed: {} };
  const block = new Set([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab']);
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (block.has(k) && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) e.preventDefault();
    if (!I.keys[k]) I.pressed[k] = true;
    I.keys[k] = true;
  });
  addEventListener('keyup', e => { I.keys[e.key.toLowerCase()] = false; });
  LL.Platform.onBlur(() => { I.keys = {}; I.mouse.down = false; if (LL.onBlur) LL.onBlur(); }); // v2.0.1: focus loss (window blur, hidden tab) arrives once through LL.Platform
  addEventListener('mousemove', e => { I.mouse.x = e.clientX; I.mouse.y = e.clientY; });
  addEventListener('mousedown', e => { if (e.button === 0 && e.target.tagName === 'CANVAS') I.mouse.down = true; });
  addEventListener('mouseup', e => { if (e.button === 0) I.mouse.down = false; });
  addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
  I.consume = k => { const v = !!I.pressed[k]; I.pressed[k] = false; return v; };
  I.endFrame = () => { I.pressed = {}; };
})(window.LL);
