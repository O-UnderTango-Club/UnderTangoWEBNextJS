// Prueba de señalización y primer cuadro con medios simulados, Node 24.
import {test} from "node:test";
import assert from "node:assert/strict";
import {receiveCamera,sendCamera} from "../../app/860-multiversos/camera-link.ts";
globalThis.window=globalThis;
globalThis.isSecureContext=true;
let probe;globalThis.document={createElement:(name)=>{assert.equal(name,"video");return probe={play:async()=>{},pause(){},videoWidth:640}}};
let offer,answer,sender,receiver,remote,peerCount=0;
function mockTrack(){return {kind:"video",readyState:"live",muted:false,stop(){this.readyState='ended';}};}
globalThis.MediaStream=class{constructor(tracks){this.tracks=tracks;}getTracks(){return this.tracks;}getVideoTracks(){return this.tracks;}};
globalThis.RTCPeerConnection=class{
 constructor(options){assert.deepEqual(options.iceServers,[]);peerCount++;this.connectionState="new";this.iceGatheringState="complete";}
 addTransceiver(kind,opts){assert.equal(kind,"video");assert.equal(opts.direction,"recvonly");receiver=this;}
 addTrack(track){assert.equal(track.kind,"video");sender=this;}
 createOffer(){return {type:'offer',sdp:"v=0\r\nm=video 9 RTP/AVP 100\r\na=recvonly\r\n"};}
 createAnswer(){return {type:'answer',sdp:"v=0\r\nm=video 9 RTP/AVP 100\r\na=candidate:host 192.168.0.45\r\n"};}
 async setLocalDescription(o){this.localDescription=o;}
 async setRemoteDescription(d){
  if(d.type==="offer"){assert.equal(d.sdp,this.createOffer().sdp);}
  else{
   assert.equal(d.sdp,this.createAnswer().sdp);
   this.connectionState=sender.connectionState="connected";
   this.ontrack({track:remote=mockTrack()});
   sender.onconnectionstatechange();this.onconnectionstatechange();
  }
 }
 close(){this.connectionState='closed';}
};
let pair,host,calls=[];
const liveTrack=mockTrack();
Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async opts=>{assert.equal(opts.audio,false);assert.equal(opts.video.facingMode.ideal,"environment");return new MediaStream([liveTrack]);}}});
globalThis.fetch=async(url,opts)=>{
 assert.equal(url,"/api/860-camara");assert.equal(opts.method,"POST");
 const {action,room,token,guest,packet}=JSON.parse(opts.body);
 calls.push(action);
 if(action==="create"){
   assert(!packet.includes("192.168"));assert(!packet.includes("candidate"));
   assert.notEqual(token,guest);
   offer=packet;pair={room,token:guest};host=token;
   return Response.json({link:"https://example.org/860-multiversos/camara#"+room+"."+guest,qr:"data:image/gif;base64,abc"});
 }
 assert.equal(room,pair.room);
 if(action==="offer"){assert.equal(token,pair.token);return Response.json({packet:offer});}
 if(action==="answer"){assert.equal(token,pair.token);assert(!packet.includes("192.168"));answer=packet;return Response.json({packet:null});}
 assert.equal(token,host);
 if(action==="status") return Response.json({packet:answer});
 if(action==="close") return Response.json({packet:null});
 throw Error(action);
};
test('El enlace privado intercambia descripciones cifradas, recibe solo video y libera ambas cámaras',async()=>{
 const pc=new AbortController(),ph=new AbortController();
 let pcLive,phLive=false,failures=[],pending;
 const error=(e)=>failures.push(e.message);
 try{
 await receiveCamera(pc.signal,u=>{
   if(u.link) pending=sendCamera(pair,"environment",ph.signal,s=>assert.equal(s.getTracks()[0],liveTrack),()=>{phLive=true},error);
   if(u.stream) pcLive=u.stream;
 },error);
 await pending;
 assert.deepEqual(failures,[]);
 assert.deepEqual(calls,["create","offer","answer","status","close"]);
 assert.equal(peerCount,2);assert.equal(phLive,true);
 assert.equal(pcLive,undefined);
 assert.equal(probe.muted,true);
 probe.onloadeddata();
 assert.equal(pcLive.getTracks()[0],remote);
 assert.equal(probe.srcObject,null);
 remote.onended();assert.match(failures[0],/celular/);
 }finally{pc.abort();ph.abort();}
 assert.equal(liveTrack.readyState,'ended');assert.equal(remote.readyState,'ended');
 assert.equal(sender.connectionState,'closed');assert.equal(receiver.connectionState,'closed');
});
