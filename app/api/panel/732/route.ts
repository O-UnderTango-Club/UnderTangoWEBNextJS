import { NextResponse } from "next/server";
import { deviceActor } from "../../../../src/lib/panel-access";
import { operationsSelected } from "../../../../src/lib/panel-operations";
import { isOperationsPreview } from "../../../../src/lib/panel-preview";
import { responseBoard, snapshot } from "../../../../src/lib/panel-server";
import { isOpenAction } from "../../../../src/lib/central-actions";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store",Vary:"Cookie","X-Robots-Tag":"noindex, nofollow"};
const send = (body:object,status=200)=>NextResponse.json(body,{headers,status});

export async function GET(req:Request){
 try{
  if(!deviceActor(req))return send({},403);
  if(!operationsSelected()||isOperationsPreview())return send({},503);
  const board=responseBoard(await snapshot(true));
  if(board.source!=="supabase")return send({},503);
  const tasks=board.tasks.filter(t=>isOpenAction(t)&&/Ø\s*360\b/i.test(t.name))
   .sort((a,b)=>a.front.localeCompare(b.front)||a.rank-b.rank||a.groupOrder-b.groupOrder)
   .map(t=>({
    title:t.name.replace(/^Ø\s*360\s*·\s*/i,""),stage:t.stage,front:t.front,rank:t.rank,
    due:t.due.slice(0,10),detail:t.description.slice(0,1400),
    note:t.stage==="waiting"?t.trigger||t.reason||t.blockers.join(" "):t.stage==="scheduled"?t.activateAt.slice(0,10):""
   }));
  return send({tasks});
 }catch{return send({},503)}
}
