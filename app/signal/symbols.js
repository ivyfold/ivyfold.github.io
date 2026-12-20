// Luminance plates for the particle sampler. White contours hold the silhouette,
// middle greys supply depth and the dark recesses keep the controls legible.
function drawingTools(ctx) {
  const shade = (v) => typeof v === "number" ? `rgb(${v},${v},${v})` : v;
  const gradient = (x1, y1, x2, y2, ...tones) => {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), shade(t)));
    return g;
  };
  function paint(path, fill, edge = 255, width = 8) {
    if (fill != null) {
      ctx.fillStyle = shade(fill);
      ctx.fill(path);
    }
    if (edge != null) {
      ctx.strokeStyle = shade(edge);
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  const shape = (d, ...args) => paint(new Path2D(d), ...args);
  const line = (d, edge = 185, width = 3) => shape(d, null, edge, width);
  function oval(x, y, rx, ry, fill, edge = 255, width = 6, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    paint(p, fill, edge, width);
  }
  function local(x, y, angle, fn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    fn();
    ctx.restore();
  }
  return { ctx, shape, line, oval, gradient, local };
}

function controller({ ctx, shape, line, oval, gradient, local }) {
  ctx.translate(525, 476);
  ctx.rotate(0.235);
  const shell = "M-255 -222 C-161 -218 161 -218 255 -222 Q352 -224 381 -109 C420 42 477 283 375 305 C308 320 275 241 188 129 Q162 98 128 98 H-128 Q-162 98 -188 129 C-275 241 -308 320 -375 305 C-477 283 -420 42 -381 -109 Q-352 -224 -255 -222Z";
  for (const sign of [-1, 1]) {
    local(0, 0, 0, () => {
      ctx.scale(sign, 1);
      shape("M131 -208 L163 -258 Q200 -274 276 -263 Q305 -260 320 -201 Z", 55);
      line("M165 -234 Q219 -249 289 -236", 211, 5);
    });
  }
  local(-15, 45, 0, () => shape(shell, gradient(-430, 0, 430, 0, 97, 22, 62, 115, 28)));
  local(-8, 23, 0, () => line(shell, 157, 4));
  shape(shell, gradient(-220, -260, 100, 301, 145, 53, 85, 20, 112));
  line("M-380 -79 Q-350 -199 -260 -199 C-135 -195 135 -195 260 -199 Q350 -199 380 -79", 232, 4);
  for (const s of [-1, 1]) {
    local(0, 0, 0, () => {
      ctx.scale(s, 1);
      line("M400 -12 Q366 66 261 120 L218 166 M395 28 Q374 82 240 156", 208, 4);
      for (let j = 0; j < 10; j++) {
        line(`M${305 + j * 7} ${201 + j * 7} l44 -69`, 147, 2);
      }
    });
  }
  // D-pad, recessed cap and four raised tactile buttons.
  oval(-251, -60, 116, 113, 23, 158, 4);
  const cross = "M-282 -152 H-220 V-92 H-158 V-30 H-220 V32 H-282 V-30 H-344 V-92 H-282Z";
  local(-4, 12, 0, () => shape(cross, 18, 143, 4));
  shape(cross, gradient(-295, -150, -215, 25, 149, 48, 102), 255, 7);
  for (let i = 0; i < 4; i++) {
    local(-251, -60, Math.PI * i / 2, () => line("M-11 -57 L0 -70 L11 -57", 228, 5));
  }
  for (const [x, y, glyph] of [[247, -141, "M0 -12 L-14 10 H14Z"], [325, -62, ""],
    [247, 16, "M-10 -10 L10 10 M-10 10 L10 -10"], [169, -62, "M-10 -10 H10 V10 H-10Z"]]) {
    local(x, y, 0, () => {
      oval(-3, 10, 37, 36, 12, 153, 3);
      oval(0, 0, 34, 33, gradient(0, -35, 0, 35, 145, 40, 59), 255, 6);
      if (glyph) line(glyph, 255, 5);
      else oval(0, 0, 12, 12, null, 255, 5);
    });
  }
  for (const x of [-123, 123]) {
    oval(x, 77, 85, 82, 19, 222, 5);
    oval(x, 70, 65, 62, 56, 135, 3);
    oval(x + 1, 48, 58, 53, gradient(x, 0, x, 100, 160, 40, 22), 255, 7);
    oval(x + 1, 48, 42, 38, 35, 181, 4);
  }
  for (const x of [-28, 6]) for (const y of [-146, -112]) {
    local(x, y, 0, () => shape("M5 0 H19 Q24 0 24 5 V19 Q24 24 19 24 H5 Q0 24 0 19 V5 Q0 0 5 0Z", 179, 255, 3));
  }
  line("M-97 -58 H-58 M58 -58 H97", 238, 10);
  for (let i = -2; i <= 2; i++) line(`M${i * 10} 22v23`, 169, 3);
}

function dumbbell({ ctx, shape, line, oval, gradient }) {
  ctx.translate(512, 512);
  ctx.rotate(-0.677);
  const metal = (r) => gradient(0, -r, 0, r, 49, 163, 57, 105, 35, 24, 91, 28);
  function plate(x, width, r) {
    const a = r * 0.44;
    const end = x + width;
    shape(`M${x} ${-r} H${end} V${r} H${x} A${a} ${r} 0 0 1 ${x} ${-r} Z`, metal(r), 248, 7);
    line(`M${x + 12} ${-r} A${a} ${r} 0 0 0 ${x + 12} ${r}`, 184, 3);
    oval(end, 0, a, r, gradient(end - a, -r, end, r, 96, 33, 82, 30), 255, 8);
    oval(end, 0, a * 0.89, r * 0.89, null, 168, 3);
  }
  plate(-415, 59, 106);
  plate(-356, 71, 188);
  plate(-285, 86, 233);
  oval(-199, 0, 71, 161, 26, 198, 4);
  plate(-199, 32, 96);
  shape("M-167 -46 H199 V46 H-167 A20 46 0 0 1 -167 -46Z", metal(46), 245, 7);
  for (let i = -112; i <= 140; i += 12) {
    line(`M${i} -40 l40 80 M${i} 40 l40 -80`, 160, 2.3);
  }
  for (const x of [-145, -131, 130, 144]) {
    line(`M${x} -46 a20 46 0 0 0 0 92`, 235, 4);
  }
  plate(167, 32, 96);
  plate(199, 86, 233);
  plate(285, 71, 188);
  plate(356, 59, 106);
  oval(415, 0, 31, 71, 17, 241, 5);
  oval(415, 0, 21, 48, metal(48), 225, 4);
  oval(420, 0, 13, 30, 20, 173, 3);
}

function book({ ctx, shape, line, oval, gradient, local }) {
  for (const s of [-1, 1]) {
    local(512, 0, 0, () => {
      ctx.scale(s, 1);
      shape("M0 653 L365 538 L462 788 L461 833 Q197 807 47 939 L0 951Z", 47, 248, 8);
      line("M0 914 Q218 768 455 798", 222, 5);
      shape("M0 642 C94 537 238 494 362 529 L438 766 V791 Q214 769 18 911 L0 912Z", gradient(0, 670, 0, 913, 67, 132, 38));
      for (let j = 0; j < 5; j++) {
        line(`M9 ${884 + j * 5} Q211 ${736 + j * 6} 437 ${764 + j * 6}`, 196, 2);
      }
      shape("M0 648 Q142 490 346 509 L419 753 Q171 738 0 886Z", gradient(0, 0, 419, 0, 38, 117, 80, 45, 111), 246, 7);
      shape("M0 648 Q128 490 315 477 L382 713 Q159 718 0 886Z", gradient(0, 0, 402, 0, 24, 89, 103, 50, 116), 255, 8);
      for (let j = 0; j < 8; j++) {
        const y = 659 + j * 23;
        line(`M52 ${y} Q150 ${y - 113} ${277 + j * 6} ${y - 126}`, 157, j === 0 ? 5 : 2.6);
      }
      line("M34 866 Q151 749 321 732", 203, 3);
    });
  }
  oval(512, 918, 47, 34, 55, 223, 6);
  line("M481 916 Q512 944 543 916", 165, 4);
  // Both leaves arc back into the stem, with broken secondary veins.
  shape("M505 668 Q548 492 479 351 Q554 482 523 664 Z", 98, 244, 7);
  shape("M510 445 C399 458 285 420 202 237 C371 227 498 293 510 445Z", gradient(274, 424, 408, 259, 31, 111, 43), 255, 9);
  line("M235 253 Q387 303 510 445 M389 332 Q340 335 300 326 M445 382 Q400 387 356 373 M415 352 Q409 309 378 282 M463 397 Q458 347 435 326", 219, 4);
  shape("M494 387 C469 200 578 109 835 64 C787 257 692 364 494 387Z", gradient(525, 178, 717, 362, 35, 116, 30), 255, 9);
  line("M494 387 Q608 211 799 88", 254, 7);
  line("M553 304 Q560 249 583 201 M610 245 Q622 181 659 146 M681 184 Q688 150 721 123 M545 319 Q615 311 667 281 M606 249 Q686 238 728 204 M672 192 Q725 185 764 154", 209, 4);
  line("M291 518 Q236 487 213 444 M735 462 Q779 431 797 378 M453 191 L407 121 M338 186 L303 154", 206, 5);
  for (const [x, y, k] of [[314, 472, 16], [772, 492, 26], [476, 91, 12]]) {
    line(`M${x - k} ${y} h${2 * k} M${x} ${y - 1.45 * k} v${2.9 * k}`, 254, 5);
  }
}

function delivery({ shape, line, oval, gradient, local }) {
  local(533, 681, -0.112, () => {
    // Rear propeller and open cargo lid.
    shape("M-348 -30 L-416 -202 L-385 -212 L-290 -50Z", 81, 238, 6);
    local(-386, -239, 0.4, () => {
      for (const angle of [0, Math.PI]) {
        local(0, 0, angle, () => {
          shape("M-4 0 C-15 -64 -61 -159 0 -159 C59 -159 23 -82 4 0Z", 99, 249, 7);
          line("M-11 -44 Q-49 -143 -6 -149", 180, 4);
        });
      }
      oval(0, 0, 27, 29, 56, 255, 7);
    });
    shape("M-330 -39 L-246 -355 Q-236 -386 -197 -382 L219 -355 L250 -44Z", 36);
    line("M-307 -57 L-229 -343 Q-225 -362 -196 -360 H165", 202, 5);
    for (const x of [-215, 215]) {
      oval(x + 34, 173, 84, 88, 38, 235, 7);
      oval(x, 173, 87, 88, gradient(x, 82, x, 255, 112, 21, 35), 255, 8);
      oval(x, 173, 59, 60, 19, 229, 5);
      oval(x, 173, 33, 33, 104, 197, 5);
      oval(x, 173, 11, 11, 28, 245, 4);
    }
    shape("M-359 -46 Q-342 104 -307 131 H283 Q325 127 347 -46Z", gradient(-306, -47, -278, 136, 26, 110, 41), 255, 9);
    shape("M-359 -50 Q-338 -99 -286 -103 H279 Q333 -103 357 -52 Q366 -29 342 -19 H-345 Q-370 -26 -359 -50Z", 43);
    line("M-351 -54 H352 M-295 105 H256", 181, 4);
    shape("M-160 -10 H152 L141 88 H-149Z", 25, 203, 4);
    line("M-111 18 H-42 M-94 40 H-42 M-74 62 H-42", 255, 7);
    shape("M-17 19 L34 0 L86 19 V58 L34 80 L-17 58Z", 109, 255, 5);
    line("M-17 19 L34 38 L86 19 M34 38 V80", 252, 4);
    for (const x of [-261, 253]) {
      shape(`M${x - 28} -55 h56 v102 q-28 18 -56 0Z`, 54, 240, 5);
      oval(x, 20, 9, 9, 185, 253, 4);
    }
  });
  local(575, 300, -0.33, () => {
    shape("M0 -245 C114 -245 224 -69 224 42 C224 174 119 232 0 232 C-123 232 -222 153 -222 38 C-222 -78 -111 -245 0 -245Z", gradient(-149, -167, 148, 176, 61, 135, 94, 47), 255, 9);
    for (const [x, y, rx, ry, a] of [[9, -195, 54, 22, 0.05], [-143, -90, 44, 24, -0.69], [-125, 89, 46, 48, -0.15], [-17, 193, 52, 21, 0.14], [187, 68, 15, 41, 0.26]]) {
      oval(x, y, rx, ry, 20, 227, 5, a);
    }
    line("M-32 -126 Q-9 -156 17 -135 M98 -131 Q133 -145 149 -106", 34, 12);
    for (const x of [-4, 118]) {
      oval(x, -62, 23, 37, 6, 210, 4);
      oval(x - 3, -78, 6, 9, 250, null);
    }
    shape("M9 32 C31 -4 99 -16 108 30 C120 91 96 142 53 139 Q-27 137 9 32Z", 12, 249, 6);
    shape("M8 109 C22 70 78 64 93 112 Q49 164 8 109Z", 117, 195, 3);
  });
  line("M776 147 L836 65 M820 183 L910 136 M297 415 Q309 483 393 527 M290 498 Q314 539 363 555", 252, 9);
  line("M70 658 H144 M46 704 H126 M87 750 H161", 207, 6);
}

const motifs = { widgetplay: controller, loadnote: dumbbell, studyseed: book, yolkaboo: delivery };

export function drawSymbol(ctx, slug) {
  ctx.save();
  try {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    motifs[slug]?.(drawingTools(ctx));
  } finally {
    ctx.restore();
  }
}
