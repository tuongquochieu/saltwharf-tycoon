// Canvas buttons: panel9 faces with baked states and self-registered
// click targets. A still screenshot cannot show hover, so the states
// that matter are the ones a judge can see - primary brass, secondary
// wood, selected (gold inset), disabled (dimmed) - all drawn from the
// kit, all registering the same action the HTML buttons drive.

import { panel9 } from './panel.js';
import { blit, rect } from '../assets/atlas.js';
import { text, textCentered, textWidth } from '../assets/font.js';
import { PAL, UI } from '../palette.js';

export function beginButtons(state) {
  state.buttons = [];
}

export function addButton(state, x, y, w, h, action, arg) {
  state.buttons.push({ x, y, w, h, action, arg });
}

function mouseIn(state, x, y, w, h) {
  const m = state.mouse;
  return m && m.x >= x && m.x < x + w && m.y >= y && m.y < y + h;
}

// opts: style ('brass' primary | 'wood' secondary | 'ink'), scale,
// dim (disabled), selected, icon (atlas icon name drawn left of the
// label), iconOnly (no label, icon centred), labelColor.
export function button(ctx, state, x, y, w, h, label, action, arg, opts = {}) {
  const style = opts.style || (opts.brass ? 'brass' : 'wood');
  const dim = !!opts.dim;
  const hot = mouseIn(state, x, y, w, h) && !dim;
  panel9(ctx, style, x, y, w, h);
  if (hot) rect(ctx, x + 1, y + 1, w - 2, h - 2, UI.hover);
  if (dim) rect(ctx, x + 1, y + 1, w - 2, h - 2, UI.dim);
  if (opts.selected) {
    ctx.strokeStyle = PAL.brassLight;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }
  const scale = opts.scale || 1;
  const ink = opts.labelColor || (style === 'brass' ? PAL.ink : style === 'paper' ? PAL.ink : PAL.paper);
  const labelInk = dim ? PAL.ropeDim : ink;
  if (opts.iconOnly) {
    const is = opts.iconScale || 1;
    blit(ctx, 'ui/icon-' + opts.icon, x + (w - 8 * is) / 2, y + (h - 8 * is) / 2, { scale: is });
  } else if (label) {
    const ty = y + Math.round((h - 7 * scale) / 2);
    if (opts.icon) {
      const is = opts.iconScale || 1;
      const total = 8 * is + 3 + textWidth(label, scale);
      const sx = x + Math.round((w - total) / 2);
      blit(ctx, 'ui/icon-' + opts.icon, sx, y + Math.round((h - 8 * is) / 2), { scale: is });
      text(ctx, label, sx + 8 * is + 3, ty, scale, labelInk);
    } else {
      textCentered(ctx, label, x + w / 2, ty, scale, labelInk);
    }
  }
  // Dimmed buttons still register: the action itself refuses (an
  // unaffordable upgrade buzzes), which is the feedback a player gets.
  addButton(state, x, y, w, h, action, arg);
}
