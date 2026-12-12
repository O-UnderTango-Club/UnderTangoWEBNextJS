export const portraitGlyphs = " .,:;-+=*#%@";

export function asciiGrid(w:number,h:number,cell:number) {
  const cols=Math.max(26,Math.min(104,Math.round(w/cell)));
  const rows=Math.max(16,Math.min(72,Math.round(h*cols*.61/w)));
  return {cols,rows,dx:w/cols,dy:h/rows};
}

export function configureAscii(g:CanvasRenderingContext2D,dx:number,dy:number) {
  g.font="650 "+Math.max(7,Math.min(dx*1.56,dy))+"px ui-monospace, Consolas, monospace";
  g.textAlign="center";
  g.textBaseline="middle";
}
