import { useLayoutEffect, useRef, type PointerEvent } from "react";

type Point = {x:number;y:number};
type Stroke = Point[];
type Brush = {ink:CanvasRenderingContext2D;width:number;height:number};

function drawStroke({ink,width,height}:Brush,points:Stroke) {
  const size=Math.max(3.5,Math.min(width,height)*.007);
  ink.lineJoin="round";
  ink.lineCap="round";
  ink.beginPath();
  points.forEach(({x,y},i)=>i ? ink.lineTo(x*width,y*height) : ink.moveTo(x*width,y*height));
  if (points.length===1) ink.lineTo(points[0].x*width+.05,points[0].y*height);
  ink.strokeStyle="#eefff7";
  ink.lineWidth=size;
  ink.shadowColor="#081213";
  ink.shadowBlur=3;
  ink.stroke();
}

export function ProjectionWhiteboard({enabled,clearVersion}:{enabled:boolean;clearVersion:number}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const brush=useRef<Brush|null>(null);
  const strokes=useRef<Stroke[]>([]);
  const active=useRef<{id:number;stroke:Stroke}|null>(null);

  useLayoutEffect(()=>{
    strokes.current=[];
    active.current=null;
    const paint=brush.current;
    if(paint)paint.ink.clearRect(0,0,paint.width,paint.height);
  },[clearVersion]);

  useLayoutEffect(()=>{
    const surface=canvas.current;
    if (!enabled || !surface) return;
    const ink=surface.getContext("2d");
    if (!ink) return;
    const resize=()=>{
      const {width,height}=surface.getBoundingClientRect();
      if(!width || !height)return;
      const ratio=Math.min(window.devicePixelRatio || 1,2,1920/Math.max(width,height));
      const w=Math.max(1,Math.round(width*ratio)), h=Math.max(1,Math.round(height*ratio));
      if(brush.current?.width===width && brush.current?.height===height && surface.width===w && surface.height===h)return;
      surface.width=w;
      surface.height=h;
      ink.setTransform(w/width,0,0,h/height,0,0);
      const paint={ink,width,height};
      brush.current=paint;
      for(const stroke of strokes.current) drawStroke(paint,stroke);
    };
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(surface);
    return ()=>{
      observer.disconnect();
      active.current=null;
      brush.current=null;
    };
  },[enabled]);

  function point(event:PointerEvent<HTMLCanvasElement>) {
    const {left,top,width,height}=event.currentTarget.getBoundingClientRect();
    return {x:Math.max(0,Math.min(1,(event.clientX-left)/width)),y:Math.max(0,Math.min(1,(event.clientY-top)/height))};
  }
  function start(event:PointerEvent<HTMLCanvasElement>) {
    const paint=brush.current;
    if(event.button!==0 || active.current || !paint)return;
    const stroke=[point(event)];
    active.current={id:event.pointerId,stroke};
    strokes.current.push(stroke);
    event.currentTarget.setPointerCapture(event.pointerId);
    drawStroke(paint,stroke);
  }
  function move(event:PointerEvent<HTMLCanvasElement>) {
    const current=active.current, paint=brush.current;
    if(current?.id!==event.pointerId || !paint)return;
    const next=point(event), last=current.stroke[current.stroke.length-1];
    if(next.x===last.x && next.y===last.y)return;
    current.stroke.push(next);
    drawStroke(paint,[last,next]);
  }
  function finish(event:PointerEvent<HTMLCanvasElement>) {
    if(active.current?.id===event.pointerId)active.current=null;
  }

  return <canvas className="projection-whiteboard" ref={canvas} hidden={!enabled}
    role="img" aria-label="Pizarra de la proyección"
    onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}/>;
}
