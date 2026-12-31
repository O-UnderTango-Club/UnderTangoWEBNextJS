// Standard GIF comment sub-blocks. Only include fields already visible in the animation.
const marker = "UT2027:v1:";
export function withPlan(bytes, plan) {
  const payload = new TextEncoder().encode(marker + JSON.stringify(plan));
  const parts = [bytes.subarray(0,-1), new Uint8Array([33,254])];
  for (let i=0; i<payload.length; i+=255) {
    const part = payload.subarray(i,i+255);
    parts.push(new Uint8Array([part.length]),part);
  }
  return new Blob([...parts,new Uint8Array([0,59])],{type:"image/gif"});
}

export function readPlan(bytes) {
  const decoder = new TextDecoder();
  if (decoder.decode(bytes.subarray(0,6)) !== "GIF89a") throw Error();
  const start = Math.max(0,bytes.length-16384);
  for (let i=start;i<bytes.length;i++) {
    if (bytes[i]!==33 || bytes[i+1]!==254 ||
        decoder.decode(bytes.subarray(i+3,i+3+marker.length))!==marker) continue;
    const data=[];
    let pos=i+2;
    while (bytes[pos]) {
      const length=bytes[pos++];
      data.push(...bytes.subarray(pos,pos+length));
      pos+=length;
    }
    if (pos!==bytes.length-2 || bytes[pos+1]!==59) continue;
    return JSON.parse(decoder.decode(new Uint8Array(data)).slice(marker.length));
  }
  throw Error();
}
