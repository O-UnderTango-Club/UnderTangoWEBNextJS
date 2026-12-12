import {useEffect,useState} from "react";
import {ballotRequest,type Host} from "./coda-ballot";

// One set of credentials per performance. Keep the session alive in memory
// for the credits. Only the camera section opens an intake window.
export function useHostedBallot({audience,clock}:{audience:boolean;clock:AudioContext|null}) {
  const [identity,setIdentity]=useState<{clock:AudioContext;host:Host}|null>(null);
  const host=identity?.clock===clock ? identity.host : null;
  useEffect(()=>{
    if (!clock) setIdentity(null);
    if (!clock || !audience || host || !location.protocol.startsWith("http")) return;
    const abort=new AbortController();
    const session=crypto.randomUUID(),hostToken=crypto.randomUUID();
    let timer=0;
    async function create(active:AudioContext) {
      try{
        const creds=await ballotRequest<Host>(session,{action:"create",hostToken},abort.signal);
        if(!abort.signal.aborted)setIdentity({clock:active,host:creds});
      }catch{
        if(!abort.signal.aborted)timer=window.setTimeout(()=>void create(active),2500);
      }
    }
    void create(clock);
    return ()=>{abort.abort();clearTimeout(timer);};
  },[audience,clock,host]);
  return {host,session:host?.session};
}
