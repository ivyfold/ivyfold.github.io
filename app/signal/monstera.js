// A bent leaf with a central rib, split lobes and internal perforations.
// The luminance of this plate controls particle density, not the final colour.
export function drawMonstera(ctx) {
  ctx.save();
  ctx.translate(512, 502);
  ctx.rotate(0.565);
  ctx.scale(1.045, 1.045);
  ctx.translate(-506, -478);
  const path = new Path2D(`M511 274
    C494 237 496 114 439 81 C354 32 202 115 178 199
    C251 130 401 174 428 225 C275 149 115 195 95 346
    C115 322 163 314 212 304 C313 284 380 308 431 361
    C239 285 77 358 118 528 C179 421 345 394 398 447
    C181 460 99 568 201 719 C223 628 318 536 430 522
    C279 600 226 746 337 818 C346 722 413 631 452 621
    C388 710 363 813 455 893 Q502 931 523 986
    C536 890 687 860 651 709 Q643 667 593 614
    C670 638 693 741 701 792 C799 690 747 586 602 511
    C700 534 834 639 816 693 C944 524 789 430 624 429
    C694 385 813 407 907 506 C933 338 756 283 592 355
    C658 289 810 275 889 325 C844 196 712 149 565 243
    C605 178 736 132 786 176 C771 110 621 32 560 110
    C524 156 534 224 511 274Z`);
  const holes = [
    [455,302,9,34,-.79],[424,410,12,30,-1.24],[461,473,8,21,-1.15],
    [409,601,9,24,.72],[551,309,8,25,.64],[582,386,10,29,1.13],
    [565,480,10,22,-.85],[589,575,10,25,-.68],[549,702,7,19,-.34],
  ];
  for (const [x,y,w,h,a] of holes) {
    const hole = new Path2D();
    hole.ellipse(x,y,w,h,a,0,Math.PI*2);
    path.addPath(hole);
  }
  const shade = ctx.createLinearGradient(85,50,909,0);
  [159,74,43,91,36,78,135].forEach((v,i) => shade.addColorStop(i/6, 'rgb('+v+','+v+','+v+')'));
  ctx.fillStyle = shade;
  ctx.fill(path,"evenodd");
  ctx.strokeStyle = "#ededed";
  ctx.lineWidth = 4.8;
  ctx.stroke(path);
  ctx.clip(path,"evenodd");
  const vein = (d, w, c) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke(new Path2D(d));
  };
  // Ridged striations fan out across each lobe.
  for (let i=0; i<185; i++) {
    const y = 246+i*4.1;
    for(const s of [-1,1]) {
      const x = 510+s*420;
      const bow = 85+55*Math.sin(y*.018+s*1.5);
      const drop = (y-373)*.85 - 55;
      vein(`M508 ${y} C${510+s*108} ${y-bow} ${510+s*282} ${y+drop-91} ${x} ${y+drop}`,
           i%7===0 ? 2 : .8, "rgba(255,255,255,.32)");
    }
  }
  const veins = [
    "M510 278 Q341 54 187 181", "M510 326 C377 214 190 197 99 322",
    "M510 413 Q241 300 117 508", "M511 487 Q232 483 192 698",
    "M511 565 Q303 698 338 812", "M515 657 Q415 798 489 920",
    "M510 279 Q596 82 758 147", "M510 329 Q738 146 874 307",
    "M508 407 Q757 284 903 490", "M510 470 Q762 464 824 683",
    "M512 555 Q717 655 705 787", "M513 648 Q621 762 573 882"
  ];
  ctx.lineCap="round";
  for(const v of veins) {
    vein(v,9,"#888");
    vein(v,3.8,"white");
  }
  const stem="M511 258 C485 411 540 709 523 983";
  vein(stem,18,"#bcbcbc");
  vein(stem,7,"white");
  // Mark the spine and the junction for a concentrated electric core.
  vein(stem,3.6,"#ff0000");
  ctx.beginPath();
  ctx.arc(510,278,11,0,2*Math.PI);
  ctx.fillStyle="#ff0000";
  ctx.fill();
  ctx.restore();
}
