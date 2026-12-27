const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"86400"};
function out(data,status){return new Response(JSON.stringify(data),{status:status||200,headers:Object.assign({"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"},CORS)});}
function token(n){const a=crypto.getRandomValues(new Uint8Array(n||32));let s="";for(const b of a)s+=String.fromCharCode(b);return btoa(s).split("+").join("-").split("/").join("_").replace(/=+$/g,"");}
function code(){const c="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",a=crypto.getRandomValues(new Uint8Array(8));let s="";for(const b of a)s+=c[b%c.length];return s;}
async function read(r){try{return await r.json();}catch(_){return {};}}
export default {async fetch(request,env){
 const u=new URL(request.url);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(u.pathname==="/")return out({service:"TRG Connect Relay",status:"online",protocol:1});
 if(u.pathname==="/health")return out({ok:true,service:"trg-connect-relay",protocol:1});
 if(request.method==="POST"&&u.pathname==="/api/rooms"){
  const d=await read(request),password=String(d.password||""),nickname=String(d.nickname||"Host").trim().slice(0,24)||"Host";
  if(password.length<8||password.length>128)return out({error:"Room password must be 8–128 characters."},400);
  const id=code(),stub=env.ROOMS.get(env.ROOMS.idFromName(id));
  const r=await stub.fetch("https://room.internal/init",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password,nickname})});
  const result=await r.json();if(!r.ok)return out(result,r.status);
  return out({roomId:id,hostToken:result.hostToken,nickname,expiresInHours:24,websocket:"wss://"+u.host+"/api/rooms/"+id+"/ws"},201);
 }
 const p=u.pathname.split("/").filter(Boolean);
 if(p.length<3||p[0]!=="api"||p[1]!=="rooms")return out({error:"Not found"},404);
 const id=p[2].toUpperCase();if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id))return out({error:"Invalid room ID"},400);
 const stub=env.ROOMS.get(env.ROOMS.idFromName(id));
 if(p.length===4&&p[3]==="join"&&request.method==="POST")return stub.fetch("https://room.internal/join",request);
 if(p.length===4&&p[3]==="ws"&&request.headers.get("Upgrade")==="websocket")return stub.fetch(new Request("https://room.internal/ws"+u.search,request));
 if(p.length===5&&p[3]==="requests"&&request.method==="GET")return stub.fetch("https://room.internal/request/status/"+encodeURIComponent(p[4]),request);
 if(p.length===6&&p[3]==="requests"&&p[5]==="decision"&&request.method==="POST")return stub.fetch("https://room.internal/request/decision/"+encodeURIComponent(p[4]),request);
 if(p.length===4&&p[3]==="leave"&&request.method==="POST")return stub.fetch("https://room.internal/leave",request);
 return out({error:"Not found"},404);
}};
export class TrgConnectRoom {
 constructor(ctx,env){this.ctx=ctx;this.env=env;}
 async fetch(request){
  const u=new URL(request.url),meta=await this.ctx.storage.get("meta");
  if(u.pathname==="/init"&&request.method==="POST"){
   if(meta)return Response.json({error:"Room already exists"},{status:409});
   const d=await read(request),password=String(d.password||"");if(password.length<8||password.length>128)return Response.json({error:"Invalid password"},{status:400});
   const salt=token(16),hash=await this.hash(password,salt),hostToken=token(32);
   await this.ctx.storage.put("meta",{salt,hash,hostToken,hostName:String(d.nickname||"Host").slice(0,24),createdAt:Date.now(),expiresAt:Date.now()+86400000});
   await this.ctx.storage.setAlarm(Date.now()+86400000);return Response.json({hostToken});
  }
  if(!meta||meta.expiresAt<Date.now())return Response.json({error:"Room expired or does not exist"},{status:404});
  if(u.pathname==="/join"&&request.method==="POST"){
   const d=await read(request),password=String(d.password||""),nickname=String(d.nickname||"Guest").trim().slice(0,24)||"Guest",ip=request.headers.get("CF-Connecting-IP")||"unknown";
   const k="attempts:"+ip;let a=await this.ctx.storage.get(k)||{count:0,resetAt:Date.now()+900000};if(a.resetAt<Date.now())a={count:0,resetAt:Date.now()+900000};if(a.count>=8)return Response.json({error:"Too many attempts. Try again in 15 minutes."},{status:429});
   if(!this.equal(await this.hash(password,meta.salt),meta.hash)){a.count++;await this.ctx.storage.put(k,a);return Response.json({error:"Incorrect room password"},{status:403});}
   if(!this.ctx.getWebSockets().some(ws=>{const x=ws.deserializeAttachment();return x&&x.role==="host";}))return Response.json({error:"Host is not connected."},{status:409});
   const pending=await this.ctx.storage.list({prefix:"pending:"});let live=0;for(const [,v] of pending)if(v.status==="pending"&&v.expiresAt>Date.now())live++;if(live>=10)return Response.json({error:"Too many pending invitations."},{status:429});
   const requestId=token(18),entry={status:"pending",nickname,ip,createdAt:Date.now(),expiresAt:Date.now()+120000};await this.ctx.storage.put("pending:"+requestId,entry);
   this.broadcast({type:"join_request",requestId,nickname,ip,expiresInSeconds:120});return Response.json({requestId,status:"pending",expiresInSeconds:120},{status:202});
  }
  if(u.pathname.startsWith("/request/status/")&&request.method==="GET"){
   const id=decodeURIComponent(u.pathname.substring(16)),v=await this.ctx.storage.get("pending:"+id);if(!v||v.expiresAt<Date.now())return Response.json({status:"expired"},{status:404});
   if(v.status==="accepted")return Response.json({status:"accepted",participantToken:v.participantToken,nickname:v.nickname});return Response.json({status:v.status});
  }
  if(u.pathname.startsWith("/request/decision/")&&request.method==="POST"){
   const header=request.headers.get("Authorization")||"",auth=header.startsWith("Bearer ")?header.slice(7):header;if(!this.equal(auth,meta.hostToken))return Response.json({error:"Host authorization required"},{status:403});
   const id=decodeURIComponent(u.pathname.substring(18)),v=await this.ctx.storage.get("pending:"+id);if(!v||v.status!=="pending"||v.expiresAt<Date.now())return Response.json({error:"Invitation expired"},{status:404});
   const d=await read(request);if(d.accept!==true){v.status="declined";delete v.ip;await this.ctx.storage.put("pending:"+id,v);this.broadcast({type:"join_declined",requestId:id});return Response.json({status:"declined"});}
   const peers=await this.ctx.storage.get("participants")||{};if(Object.keys(peers).length>=7)return Response.json({error:"Room is full (maximum 8 people including host)."},{status:409});
   const participantToken=token(32);peers[participantToken]={nickname:v.nickname,joinedAt:Date.now()};await this.ctx.storage.put("participants",peers);
   v.status="accepted";v.participantToken=participantToken;delete v.ip;await this.ctx.storage.put("pending:"+id,v);this.broadcast({type:"join_accepted",requestId:id,nickname:v.nickname});return Response.json({status:"accepted"});
  }
  if(u.pathname==="/ws"&&request.headers.get("Upgrade")==="websocket"){
   const t=u.searchParams.get("token")||"";let role="",nickname="";
   if(this.equal(t,meta.hostToken)){role="host";nickname=meta.hostName;}else{const peers=await this.ctx.storage.get("participants")||{};if(peers[t]){role="peer";nickname=peers[t].nickname;}}
   if(!role)return new Response("Unauthorized",{status:401});
   const pair=new WebSocketPair(),client=pair[0],server=pair[1];this.ctx.acceptWebSocket(server);server.serializeAttachment({role,nickname,token:t});
   const project=await this.ctx.storage.get("project")||{};server.send(JSON.stringify({type:"connected",role,nickname,project,participants:this.participants()}));this.broadcast({type:"participants",participants:this.participants()});return new Response(null,{status:101,webSocket:client});
  }
  if(u.pathname==="/leave"&&request.method==="POST"){
   const header=request.headers.get("Authorization")||"",auth=header.startsWith("Bearer ")?header.slice(7):header,peers=await this.ctx.storage.get("participants")||{};if(peers[auth]){delete peers[auth];await this.ctx.storage.put("participants",peers);}return Response.json({ok:true});
  }
  return Response.json({error:"Not found"},{status:404});
 }
 async hash(password,salt){const e=new TextEncoder(),key=await crypto.subtle.importKey("raw",e.encode(password),"PBKDF2",false,["deriveBits"]),bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:e.encode(salt),iterations:120000,hash:"SHA-256"},key,256);return Array.from(new Uint8Array(bits)).map(x=>x.toString(16).padStart(2,"0")).join("");}
 equal(a,b){a=String(a||"");b=String(b||"");if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
 participants(){return this.ctx.getWebSockets().map(ws=>{const a=ws.deserializeAttachment();return a?{nickname:a.nickname,role:a.role}:null;}).filter(Boolean);}
 broadcast(value,except){const s=JSON.stringify(value);for(const ws of this.ctx.getWebSockets())if(ws!==except)try{ws.send(s);}catch(_){}}
 async webSocketMessage(ws,message){const s=typeof message==="string"?message:new TextDecoder().decode(message);if(s.length>49152){ws.close(1009,"Message too large");return;}let d;try{d=JSON.parse(s);}catch(_){return;}if(!d||!["edit","cursor","snapshot","presence"].includes(d.type))return;const a=ws.deserializeAttachment()||{};if((d.type==="edit"||d.type==="snapshot")&&d.payload&&typeof d.payload.path==="string"&&typeof d.payload.text==="string"){const project=await this.ctx.storage.get("project")||{};project[d.payload.path]={type:"file",content:d.payload.text,updatedAt:Date.now()};await this.ctx.storage.put("project",project);}const n=(await this.ctx.storage.get("sequence")||0)+1;await this.ctx.storage.put("sequence",n);this.broadcast({type:d.type,sequence:n,sender:a.nickname||"Unknown",payload:d.payload},ws);}
 async webSocketClose(ws){try{ws.close();}catch(_){}this.broadcast({type:"participants",participants:this.participants()});}
 async webSocketError(ws){try{ws.close();}catch(_){}this.broadcast({type:"participants",participants:this.participants()});}
 async alarm(){for(const ws of this.ctx.getWebSockets())try{ws.close(1001,"Room expired");}catch(_){}await this.ctx.storage.deleteAll();}
}