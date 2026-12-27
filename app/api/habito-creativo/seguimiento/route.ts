import {habitConfig,habitRpc,reply,ref,readBody} from "../../../../src/lib/habito-server";
import {sameOrigin} from "../../../../src/lib/panel-access";
import {authorize,PanelError} from "../../../../src/lib/panel-server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function permitted(req:Request){try{return (await authorize(req)).toLowerCase()==="pablocieslik@gmail.com"?null:reply({error:"forbidden"},403);}catch(e){return reply({error:"access"},e instanceof PanelError?e.status:401);}}
export async function GET(req:Request){
  const denial=await permitted(req);if(denial)return denial;
  const cfg=habitConfig(req,"operator");return cfg?habitRpc(cfg,"ut_habito_operator_v1",{p_op:"read"}):reply({error:"offline"},503);
}
export async function POST(req:Request){
  if(!sameOrigin(req))return reply({error:"origin"},403);
  const denial=await permitted(req);if(denial)return denial;
  const cfg=habitConfig(req,"operator");if(!cfg)return reply({error:"offline"},503);
  try{const d=await readBody(req);if(!["sent","stop","reviewed"].includes(d?.op)||typeof d.id!=="string"||!ref.test(d.id)||(d.op==="sent"&&(!Number.isInteger(d.day)||d.day<1||d.day>7)))return reply({error:"invalid"},400);
    return habitRpc(cfg,"ut_habito_operator_v1",{p_op:d.op,p_ref:d.id,p_day:d.op==="sent"?d.day:null});
  }catch{return reply({error:"invalid"},400);}
}
