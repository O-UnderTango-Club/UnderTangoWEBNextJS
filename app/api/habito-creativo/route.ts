import {habitConfig,habitRpc,reply,ref,readBody,hashAccess,habitRate,clean} from "../../../src/lib/habito-server";
import {sameOrigin} from "../../../src/lib/panel-access";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(req:Request){
  if(!sameOrigin(req))return reply({error:"origin"},403);
  const cfg=habitConfig(req,"participant");
  if(!cfg)return reply({error:"offline"},503);
  if(Number(req.headers.get("content-length"))>2048)return reply({error:"invalid"},413);
  let d:Record<string,unknown>;
  try{const raw=await readBody(req);if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new Error();d=raw;}catch(e){return reply({error:"invalid"},e instanceof RangeError?413:400);}
  if(typeof d.id!=="string"||!ref.test(d.id)||typeof d.token!=="string"||!/^[a-f0-9]{64}$/.test(d.token))return reply({error:"invalid"},400);
  if(typeof d.op!=="string"||!["enroll","read","practice","stop","remove"].includes(d.op))return reply({error:"invalid"},400);
  const base={p_op:d.op,p_ref:d.id,p_access:hashAccess(d.token)};
  if(d.op==="practice"){
    if(!Number.isInteger(d.day)||Number(d.day)<1||Number(d.day)>7||typeof d.done!=="boolean")return reply({error:"invalid"},400);
    return habitRpc(cfg,"ut_habito_participant_v1",{...base,p_data:{day:d.day,done:d.done}});
  }
  if(d.op!=="enroll")return habitRpc(cfg,"ut_habito_participant_v1",base);
  const discipline=clean(d.discipline,100,1),motivation=clean(d.motivation,240),timezone=clean(d.timezone,100,1);
  if(!discipline||motivation===null||!timezone||d.consent!==true||d.website!==""||typeof d.exercises!=="boolean"||![5,10,15,20,30,45,60].includes(Number(d.minutes))||typeof d.category!=="string"||!["painting","writing","music","movement","study","other"].includes(d.category)||typeof d.channel!=="string"||!["self","email","whatsapp"].includes(d.channel))return reply({error:"invalid"},400);
  try{new Intl.DateTimeFormat("en",{timeZone:timezone}).format();}catch{return reply({error:"invalid"},400);}
  // Goals are not a channel for personal/contact data. Do not collect email/phone unless chosen.
  if(/[@]|https?:|(?:\d[ .()+-]*){7}/iu.test(discipline+" "+motivation))return reply({error:"invalid"},400);
  let contact:string|null=null,time:string|null=null;
  if(d.channel!=="self"){
    if(d.contactConsent!==true||typeof d.time!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)||typeof d.contact!=="string")return reply({error:"invalid"},400);
    time=d.time;contact=d.contact.trim();
    if(d.channel==="email"&&(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(contact)||contact.length>254))return reply({error:"invalid"},400);
    if(d.channel==="whatsapp"){contact=contact.replace(/[\s()-]/g,"");if(!/^\+[1-9]\d{7,14}$/.test(contact))return reply({error:"invalid"},400);}
  }
  const rate=habitRate(req,cfg);if(!rate)return reply({error:"offline"},503);
  return habitRpc(cfg,"ut_habito_participant_v1",{...base,p_rate:rate,p_data:{discipline,motivation,timezone,category:d.category,minutes:Number(d.minutes),channel:d.channel,exercises:d.exercises,contact,time,consent:true,contactConsent:d.channel!=="self"}});
}
