import React,{useLayoutEffect,useRef} from "react";

// Size the selection to the real button, also after responsive layout/font changes.
export function Selection({className,value,children}) {
  const ref=useRef();
  useLayoutEffect(()=>{
    const root=ref.current;
    const position=()=>{
      const selected=root.querySelector('button[aria-pressed=true]');
      if(!selected || !selected.offsetWidth)return;
      root.style.setProperty("--left",selected.offsetLeft+"px");
      root.style.setProperty("--size",selected.offsetWidth+"px");
    };
    position();
    const observer=new ResizeObserver(position);
    observer.observe(root);
    for(const button of root.children)observer.observe(button);
    return ()=>observer.disconnect();
  },[value]);
  return <div className={className+" selection"} ref={ref}>{children}</div>
}

// A compact history of the levels received by the UI, not a hardware clock.
// Keep a bounded list of transitions and avoid React renders for each tick.
export function LevelTrace({level,pin}) {
  const path=useRef(), history=useRef([]);
  useLayoutEffect(()=>{
    const target=path.current;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let timer;
    const draw=()=>{
      if(document.hidden || !target.getClientRects().length)return;
      const end=performance.now(), start=end-6000;
      const changes=history.current;
      while(changes.length>1&&changes[1].time<=start)changes.shift();
      const x=t=>Math.max(0,(t-start)/100).toFixed(2);
      let d="";
      for(const {time,y} of changes)d+=d?"H"+x(time)+"V"+y:"M"+x(time)+" "+y;
      if(d)target.setAttribute("d",d+"H60");
    };
    const sync=()=>{
      clearInterval(timer);
      if(!reduce.matches)timer=setInterval(draw,100);
      draw();
    };
    sync();
    reduce.addEventListener("change",sync);
    return ()=>{clearInterval(timer);reduce.removeEventListener("change",sync)};
  },[]);
  useLayoutEffect(()=>{
    const changes=history.current;
    const y=(18-15*Math.min(1,Math.max(0,Number(level)||0))).toFixed(2);
    if(changes.at(-1)?.y!==y)changes.push({y,time:performance.now()});
    if(changes.length>200)changes.shift();
    if(changes.length===1 || matchMedia("(prefers-reduced-motion: reduce)").matches)
      path.current.setAttribute("d","M0 "+y+"H60");
  },[level]);
  return <svg className="level-trace" viewBox="0 0 60 21" aria-hidden="true">
    <title>GPIO {pin} · Last six seconds of displayed levels</title>
    <path d="M0 3H60M0 18H60" stroke="#cbd6e6" strokeDasharray="2 3"/>
    <path ref={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
  </svg>
}
