"use client";

import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createIndexTransfer, createViewerTransfer } from "./transfer";

export const reducedMotion=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function useProjectionDialog({stageRef,light,trigger,onClose,next,onChange}) {
  const dialog=useRef(null);
  const canvas=useRef(null);
  const transfer=useRef(null);
  const [phase,setPhase]=useState(()=>reducedMotion() ? "ready" : "opening");
  const changing=!!next;
  const moving=phase!=="ready" || changing;
  const closing=phase==="closing";

  useLayoutEffect(()=>{
    const element=dialog.current;
    const previous=trigger ?? document.activeElement;
    element.showModal();
    return ()=>{
      element.close();
      // React removes inert from the source in the same commit.
      queueMicrotask(()=>{
        if (!element.isConnected && previous?.isConnected) previous.focus({preventScroll:true});
      });
    };
  },[trigger]);

  // Keep the native dialog in the top layer until the light reaches its
  // destination. An early close reverses the same paths without remeasuring.
  const finish=useEffectEvent(open=>{
    if (changing) flushSync(onChange);
    else if (open) flushSync(()=>setPhase("ready"));
    else onClose();
  });
  useLayoutEffect(()=>{
    if (!moving) return;
    const element=dialog.current;
    const animation=changing
      ? createIndexTransfer(element.querySelector("[data-index]"),element.querySelector("[data-preview]"),canvas.current,light,finish)
      : createViewerTransfer(stageRef.current,element,canvas.current,light,finish);
    transfer.current=animation;
    return ()=>{
      animation.dispose();
      transfer.current=null;
    };
  },[moving,changing,stageRef,light]);
  useLayoutEffect(()=>transfer.current?.aim(changing ? !next.index : !closing),[moving,changing,next,closing]);

  function close() {
    if (reducedMotion()) onClose();
    else setPhase("closing");
  }
  const dialogProps={
    ref:dialog,
    onCancel:e=>{e.preventDefault(); close();},
    onClick:e=>{if (e.target===e.currentTarget) close();},
  };
  return {dialogProps,dialog,canvas,moving,close};
}
