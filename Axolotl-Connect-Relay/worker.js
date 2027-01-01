function equalHash(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function usersForChatName(key,users){return users?.[key]?.username||key;}
function accountBanned(user){return !!user&&(user.banned===true||Number(user.bannedUntil||0)>Date.now());}
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Cache-Control":"no-store"};
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{"Content-Type":"application/json; charset=utf-8",...CORS}});

const ADMIN_BOOTSTRAP_CUTOFF=1798422000000;
const DEFAULT_CONNECT_UI={schema:1,version:1,refreshSeconds:30,announcement:"",menu:[{id:"profile",label:"MY PROFILE",enabled:true},{id:"admin",label:"🛡 ADMIN PANEL",enabled:true,adminOnly:true},{id:"friends",label:"FRIENDS · LIST & REQUESTS",enabled:true},{id:"messages",label:"MESSAGES · DIRECT & GROUP CHATS",enabled:true},{id:"create_room",label:"CREATE ROOM",enabled:true},{id:"rooms",label:"ROOMS · BROWSE AVAILABLE ROOMS",enabled:true},{id:"join_room",label:"JOIN ROOM BY ID",enabled:true},{id:"project_files",label:"PROJECT FILES",enabled:true},{id:"manage_account",label:"MANAGE ACCOUNT",enabled:true},{id:"leave_room",label:"LEAVE CURRENT ROOM",enabled:true},{id:"logout",label:"LOG OUT",enabled:true}]};
function base32Encode(bytes){const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let bits=0,value=0,out="";for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5;}}if(bits)out+=alphabet[(value<<(5-bits))&31];return out;}
function base32Decode(text){const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let bits=0,value=0,out=[];for(const ch of String(text||"").toUpperCase().replace(/=+$/,"")){const n=alphabet.indexOf(ch);if(n<0)continue;value=(value<<5)|n;bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}return new Uint8Array(out);}
async function totpCode(secret,step){const key=await crypto.subtle.importKey("raw",base32Decode(secret),{name:"HMAC",hash:"SHA-1"},false,["sign"]);const counter=new Uint8Array(8);let n=BigInt(step);for(let i=7;i>=0;i--){counter[i]=Number(n&255n);n>>=8n;}const mac=new Uint8Array(await crypto.subtle.sign("HMAC",key,counter));const offset=mac[mac.length-1]&15;const value=((mac[offset]&127)<<24)|((mac[offset+1]&255)<<16)|((mac[offset+2]&255)<<8)|(mac[offset+3]&255);return String(value%1000000).padStart(6,"0");}
async function verifyTotp(secret,code){if(!/^\d{6}$/.test(String(code||"")))return false;const step=Math.floor(Date.now()/30000);for(let drift=-1;drift<=1;drift++)if(await totpCode(secret,step+drift)===String(code))return true;return false;}

const enc=new TextEncoder();
const PBKDF2_ITERATIONS=100000;
const rand=n=>{const b=crypto.getRandomValues(new Uint8Array(n));return btoa(String.fromCharCode(...b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");};
const roomCode=()=>{const c="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",b=crypto.getRandomValues(new Uint8Array(8));return [...b].map(x=>c[x%c.length]).join("");};
const body=async r=>{try{return await r.json()}catch{return {}}};
const auth=r=>(r.headers.get("Authorization")||"").replace(/^Bearer /,"");
async function digest(password,salt){const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:PBKDF2_ITERATIONS,hash:"SHA-256"},key,256);return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,"0")).join("");}
export default {async fetch(req,env){const u=new URL(req.url),p=u.pathname.split("/").filter(Boolean);if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});if(u.pathname==="/"||u.pathname==="/health")return json({service:"Axolotl Connect",status:"online",protocol:2});
const global=env.ROOMS.get(env.ROOMS.idFromName("__axolotl_connect_accounts_v2"));
if(p[0]==="api"&&p[1]==="auth"&&req.method==="POST")return global.fetch(new Request("https://global/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="auth"&&p[2]==="identity"&&req.method==="GET")return global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});
if(p[0]==="api"&&p[1]==="friends")return global.fetch(new Request("https://global/friends/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="chat")return global.fetch(new Request("https://global/chat/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="account"&&p[2]==="delete")return global.fetch(new Request("https://global/account/delete/"+(p[3]||"prepare"),req));
if(p[0]==="api"&&p[1]==="users")return global.fetch(new Request("https://global/users/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="profile")return global.fetch(new Request("https://global/profile/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="stats")return global.fetch(new Request("https://global/stats/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="connect"&&p[2]==="config"&&req.method==="GET")return global.fetch("https://global/connect/config");
if(p[0]==="api"&&p[1]==="security")return global.fetch(new Request("https://global/security/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="admin")return global.fetch(new Request("https://global/admin/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="rooms"&&p.length===2&&req.method==="POST"){const d=await body(req),user=await global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});if(!user.ok)return json({error:"Sign in required"},401);const identity=await user.json(),name=String(d.name||"Room").trim().slice(0,48)||"Room",visibility=["private","friends","public"].includes(d.visibility)?d.visibility:"private",password=String(d.password||""),id=roomCode(),ownerToken=rand(32),passwordSalt=password?rand(16):"",passwordHash=password?await digest(password,passwordSalt):"",stub=env.ROOMS.get(env.ROOMS.idFromName(id));if(password&&(password.length<6||password.length>128))return json({error:"Room password must be 6–128 characters."},400);if(password&&visibility!=="private")return json({error:"Room passwords can only be used with private rooms."},400);const init=await stub.fetch("https://room/init",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,name,visibility,owner:identity.username,ownerToken,passwordSalt,passwordHash})});if(!init.ok)return init;await global.fetch("https://global/rooms/add",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({id,name,visibility,owner:identity.username,ownerToken})});return json({roomId:id,name,visibility,ownerToken},201);}
if(p[0]==="api"&&p[1]==="invitations"&&req.method==="GET")return global.fetch("https://global/invitations/list",{headers:{Authorization:"Bearer "+auth(req)}});
if(p[0]==="api"&&p[1]==="invitations"&&p[2]&&req.method==="POST")return global.fetch(new Request("https://global/invitations/"+p[2],req));
if(p[0]==="api"&&p[1]==="rooms"&&p[2]==="list"&&req.method==="GET")return global.fetch("https://global/rooms/list",{headers:{Authorization:"Bearer "+auth(req)}});
if(p[0]==="api"&&p[1]==="rooms"&&p.length>=3){const id=p[2].toUpperCase(),stub=env.ROOMS.get(env.ROOMS.idFromName(id));if(p[3]==="join"&&req.method==="POST"){const d=await body(req),g=await global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});if(!g.ok)return json({error:"Sign in required"},401);const user=await g.json();const joined=await stub.fetch("https://room/join",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:user.username,token:auth(req),password:d.password||""})});if(!joined.ok)return joined;const joinData=await joined.clone().json();await global.fetch("https://global/rooms/member/add",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({roomId:id,username:user.username,participantToken:joinData.participantToken})});return joined;}
if(p[3]==="invite"&&req.method==="POST"){const d=await body(req),g=await global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});if(!g.ok)return json({error:"Sign in required"},401);const user=await g.json(),target=String(d.username||"").trim();const invited=await stub.fetch("https://room/invite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({owner:user.username,target})});if(!invited.ok)return invited;const info=await stub.fetch("https://room/info"),room=await info.json();return global.fetch("https://global/invitations/add",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({roomId:id,owner:user.username,target,name:room.name||"Axolotl room"})});}
if(p[3]==="admin"&&p[4]==="rename"&&req.method==="POST"){const renamed=await stub.fetch(new Request("https://room/admin/rename",req));if(renamed.ok){const data=await renamed.clone().json();await global.fetch("https://global/rooms/rename",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,name:data.name,ownerToken:auth(req)})});}return renamed;}
if(p[3]==="files")return stub.fetch(new Request("https://room/files/"+p.slice(4).join("/")+u.search,req));
if(p[3]==="ws"&&req.headers.get("Upgrade")==="websocket")return stub.fetch(new Request("https://room/ws"+u.search,req));
if(p[3]==="data")return stub.fetch(new Request("https://room/data",req));
if(p[3]==="delete"&&req.method==="POST"){const deleted=await stub.fetch(new Request("https://room/delete",req));if(deleted.ok)await global.fetch("https://global/rooms/remove",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,ownerToken:auth(req)})});return deleted;}}
return json({error:"Not found"},404);}};
export class TrgConnectRoom{
 constructor(ctx,env){this.ctx=ctx;this.env=env;}
 async fetch(req){const u=new URL(req.url),path=u.pathname.slice(1),d=await body(req);
 const accountUsers=await this.ctx.storage.get("users")||{};let nextAccountId=Math.max(1,Number(await this.ctx.storage.get("nextAccountId"))||1),idsChanged=false;
 const assignedIds=new Set(Object.values(accountUsers).map(x=>x?.accountId).filter(Boolean));
 for(const id of assignedIds){const m=/^Axolotl-(\d+)$/.exec(id);if(m)nextAccountId=Math.max(nextAccountId,Number(m[1])+1);}
 const missingIds=Object.entries(accountUsers).filter(([,x])=>x&&!x.accountId).sort((a,b)=>(a[1].createdAt||0)-(b[1].createdAt||0)||a[0].localeCompare(b[0]));
 for(const [,user] of missingIds){let id;do{id="Axolotl-"+String(nextAccountId++).padStart(6,"0");}while(assignedIds.has(id));user.accountId=id;assignedIds.add(id);idsChanged=true;}
 if(idsChanged){await this.ctx.storage.put("users",accountUsers);await this.ctx.storage.put("nextAccountId",nextAccountId);}else if(Number(await this.ctx.storage.get("nextAccountId"))!==nextAccountId)await this.ctx.storage.put("nextAccountId",nextAccountId);
 if(path==="register"&&req.method==="POST"){const username=String(d.username||"").normalize("NFKC").trim(),password=String(d.password||"");if(!/^[A-Za-z0-9_]{3,20}$/.test(username)||password.length<10||password.length>128)return json({error:"Username must be 3–20 letters, numbers or underscores; password must be at least 10 characters."},400);const users=await this.ctx.storage.get("users")||{};const key=username.toLowerCase();if(Object.keys(users).some(existing=>existing.normalize("NFKC").toLowerCase()===key)||users[key])return json({error:"That username is already taken. Usernames are case-insensitive."},409);const salt=rand(16),hash=await digest(password,salt),accountId="Axolotl-"+String(nextAccountId).padStart(6,"0");users[key]={username,accountId,salt,hash,createdAt:Date.now(),blocked:[],allowed:[]};await this.ctx.storage.put("users",users);await this.ctx.storage.put("nextAccountId",nextAccountId+1);return json({username,accountId},201);}
 if(path==="login"&&req.method==="POST"){const users=await this.ctx.storage.get("users")||{},u=users[String(d.username||"").toLowerCase()],password=String(d.password||"");if(password.length>128)return json({error:"Invalid username or password"},401);const candidateHash=await digest(password,u?.salt||"axolotl-connect-invalid-user-salt");if(!u||!equalHash(candidateHash,u.hash))return json({error:"Invalid username or password"},401);if(accountBanned(u))return json({error:"This account is banned or temporarily suspended. Contact Axolotl Connect support."},403);if(u.twoFactor?.enabled&&!await verifyTotp(u.twoFactor.secret,d.totp))return json({twoFactorRequired:true,error:"Enter the six-digit code from your authenticator app."});const sessions=await this.ctx.storage.get("sessions")||{},token=rand(32);sessions[token]={username:u.username,createdAt:Date.now()};await this.ctx.storage.put("sessions",sessions);return json({username:u.username,accountId:u.accountId||"",token,admin:u.role==="admin"});}
 const sessions=await this.ctx.storage.get("sessions")||{},token=auth(req),session=sessions[token],username=session?.username;
 const currentUsers=await this.ctx.storage.get("users")||{},currentUser=username?currentUsers[username.toLowerCase()]:null;
 if(username&&(!currentUser||accountBanned(currentUser))){delete sessions[token];await this.ctx.storage.put("sessions",sessions);return json({error:"This account is unavailable or banned."},403);}
 if(path==="rooms/canjoin"&&req.method==="POST"){const owner=String(d.owner||"").toLowerCase(),visitor=String(d.username||"").toLowerCase(),users=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{},o=users[owner],v=users[visitor];if(!o||!v)return json({allowed:false});if((o.blocked||[]).includes(visitor))return json({allowed:false,reason:"blocked"});const whitelisted=(o.allowed||[]).includes(visitor);if(owner!==visitor&&(o.allowed||[]).length&&!whitelisted&&!d.passwordAuthorized)return json({allowed:false,reason:"not_whitelisted",whitelisted:false});if(d.visibility==="friends"&&owner!==visitor&&!(friends[owner]||[]).includes(visitor))return json({allowed:false,reason:"friends_only",whitelisted});return json({allowed:true,whitelisted});}
 if(path==="rooms/member/add"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const key=username.toLowerCase(),members=await this.ctx.storage.get("roomMemberships")||{},list=(members[key]||[]).filter(x=>x.id!==d.roomId);list.push({id:d.roomId,participantToken:d.participantToken});members[key]=list;await this.ctx.storage.put("roomMemberships",members);return json({ok:true});}
 if(path==="rooms/add"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const rooms=await this.ctx.storage.get("ownedRooms")||{};rooms[username.toLowerCase()]=[...(rooms[username.toLowerCase()]||[]),{id:d.id,name:d.name,visibility:d.visibility,ownerToken:d.ownerToken}];await this.ctx.storage.put("ownedRooms",rooms);const all=await this.ctx.storage.get("allRooms")||{};all[d.id]={id:d.id,name:d.name,visibility:d.visibility,owner:d.owner,createdAt:Date.now()};await this.ctx.storage.put("allRooms",all);return json({ok:true});}
 if(path==="rooms/remove"&&req.method==="POST"){const rooms=await this.ctx.storage.get("ownedRooms")||{};let removed=false;for(const key of Object.keys(rooms)){const before=rooms[key]||[];rooms[key]=before.filter(room=>!(room.id===d.id&&room.ownerToken===d.ownerToken));if(rooms[key].length!==before.length)removed=true;}await this.ctx.storage.put("ownedRooms",rooms);const all=await this.ctx.storage.get("allRooms")||{};delete all[d.id];await this.ctx.storage.put("allRooms",all);return json({removed});}
 if(path==="rooms/rename"&&req.method==="POST"){const rooms=await this.ctx.storage.get("ownedRooms")||{};let entry=null;for(const list of Object.values(rooms)){const found=(list||[]).find(x=>x.id===d.id&&x.ownerToken===d.ownerToken);if(found){entry=found;break;}}if(!entry)return json({error:"Only the room owner can rename this room."},403);const name=String(d.name||"").trim().slice(0,48);if(!name)return json({error:"Room name is required."},400);entry.name=name;await this.ctx.storage.put("ownedRooms",rooms);const all=await this.ctx.storage.get("allRooms")||{};if(all[d.id])all[d.id].name=name;await this.ctx.storage.put("allRooms",all);return json({renamed:true,name});}
 if(path==="rooms/list"){if(!username)return json({error:"Sign in required"},401);const all=await this.ctx.storage.get("allRooms")||{},friends=await this.ctx.storage.get("friends")||{},mine=await this.ctx.storage.get("ownedRooms")||{};for(const [owner,items] of Object.entries(mine))for(const r of items||[])if(!all[r.id])all[r.id]={id:r.id,name:r.name,visibility:r.visibility,owner,createdAt:Date.now()};const own=mine[username.toLowerCase()]||[],ownById=Object.fromEntries(own.map(x=>[x.id,x]));const rooms=Object.values(all).filter(r=>r.visibility==="public"||r.owner.toLowerCase()===username.toLowerCase()||(r.visibility==="friends"&&(friends[username.toLowerCase()]||[]).includes(r.owner.toLowerCase()))).map(r=>({...r,ownerToken:ownById[r.id]?.ownerToken||""}));return json({rooms});}
 if(path==="invitations/add"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const target=String(d.target||"").toLowerCase(),users=await this.ctx.storage.get("users")||{};if(!users[target])return json({error:"User not found"},404);const invites=await this.ctx.storage.get("invitations")||{};const list=invites[target]||[];list.push({roomId:d.roomId,owner:d.owner,name:d.name||"Axolotl room",createdAt:Date.now(),status:"pending"});invites[target]=list;await this.ctx.storage.put("invitations",invites);return json({ok:true});}
 if(path==="invitations/list"&&req.method==="GET"){if(!username)return json({error:"Sign in required"},401);const invites=await this.ctx.storage.get("invitations")||{};return json({invitations:invites[username.toLowerCase()]||[]});}
 if(path==="invitations/accept"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const id=String(d.roomId||"").toUpperCase(),invites=await this.ctx.storage.get("invitations")||{},list=invites[username.toLowerCase()]||[],item=list.find(x=>x.roomId===id);if(!item)return json({error:"Invitation not found"},404);const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(id)),accepted=await stub.fetch("https://room/invite/accept",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({target:username})});if(!accepted.ok)return accepted;invites[username.toLowerCase()]=list.filter(x=>x.roomId!==id);await this.ctx.storage.put("invitations",invites);return json({accepted:true,roomId:id});}
 if(path==="invitations/decline"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const id=String(d.roomId||"").toUpperCase(),invites=await this.ctx.storage.get("invitations")||{};invites[username.toLowerCase()]=(invites[username.toLowerCase()]||[]).filter(x=>x.roomId!==id);await this.ctx.storage.put("invitations",invites);return json({declined:true});}
 if(path==="connect/config"&&req.method==="GET"){const config=await this.ctx.storage.get("connectUiConfig")||DEFAULT_CONNECT_UI;return json(config);}
 if(path==="identity"){if(!username)return json({error:"Sign in required"},401);const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];return json({username,accountId:user?.accountId||"",admin:user?.role==="admin",profile:{displayName:user?.displayName||user?.username||username,bio:user?.bio||"",avatarUrl:user?.avatarUrl||""}});}
 if(path==="admin/bootstrap"&&req.method==="POST"){
  if(!username||username.toLowerCase()!=="samuel")return json({error:"Administrator bootstrap is restricted."},403);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  if(!user||!Number.isFinite(user.createdAt)||user.createdAt>ADMIN_BOOTSTRAP_CUTOFF)return json({error:"This account was not registered before administrator setup."},403);
  user.role="admin";user.adminGrantedAt=Date.now();await this.ctx.storage.put("users",users);return json({admin:true,username:user.username});
 }
 if(path==="admin/connect-config"&&req.method==="POST"){if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);const incoming=d.config;if(!incoming||typeof incoming!=="object"||!Array.isArray(incoming.menu)||incoming.menu.length>16)return json({error:"Invalid Connect UI configuration."},400);const allowed=new Set(["profile","admin","friends","messages","create_room","rooms","join_room","project_files","manage_account","leave_room","logout"]),menu=[],seen=new Set();for(const item of incoming.menu){if(!item||!allowed.has(String(item.id))||seen.has(String(item.id)))return json({error:"Unknown or duplicate menu action."},400);seen.add(String(item.id));menu.push({id:String(item.id),label:String(item.label||"").trim().slice(0,48)||String(item.id).toUpperCase(),enabled:item.enabled!==false,adminOnly:item.id==="admin"});}const previous=await this.ctx.storage.get("connectUiConfig")||DEFAULT_CONNECT_UI;const config={schema:1,version:(Number(previous.version)||1)+1,refreshSeconds:30,announcement:String(incoming.announcement||"").trim().slice(0,180),menu};await this.ctx.storage.put("connectUiConfig",config);return json({saved:true,config});}
 if(path==="admin/users"&&req.method==="GET"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const users=await this.ctx.storage.get("users")||{};
  return json({users:Object.values(users).map(x=>({username:x.username,accountId:x.accountId||"",createdAt:x.createdAt,banned:accountBanned(x),bannedUntil:Number(x.bannedUntil)||0,role:x.role==="admin"?"admin":"user",displayName:x.displayName||x.username,bio:x.bio||""})).sort((a,b)=>a.createdAt-b.createdAt)});
 }
 if((path==="admin/ban"||path==="admin/unban")&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const target=String(d.username||"").trim().toLowerCase(),users=await this.ctx.storage.get("users")||{},victim=users[target];
  if(!victim)return json({error:"Account not found."},404);
  if(target==="samuel")return json({error:"The administrator account cannot be banned."},403);
  victim.banned=path==="admin/ban";victim.bannedUntil=0;victim.bannedAt=victim.banned?Date.now():0;victim.bannedBy=currentUser.username;
  await this.ctx.storage.put("users",users);
  if(victim.banned){
   const sessionsNow=await this.ctx.storage.get("sessions")||{};for(const k of Object.keys(sessionsNow))if((sessionsNow[k]?.username||"").toLowerCase()===target)delete sessionsNow[k];await this.ctx.storage.put("sessions",sessionsNow);
   const memberships=await this.ctx.storage.get("roomMemberships")||{};for(const room of memberships[target]||[]){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/remove-member",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:victim.username,participantToken:room.participantToken})});}catch{}}delete memberships[target];await this.ctx.storage.put("roomMemberships",memberships);
  }
  const ownedRooms=await this.ctx.storage.get("ownedRooms")||{};
  for(const room of ownedRooms[target]||[]){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/owner/set-ban",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+room.ownerToken},body:JSON.stringify({banned:!!victim.banned})});}catch{}}
  return json({ok:true,username:victim.username,banned:!!victim.banned});
 }
 if(path==="admin/temp-ban"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const target=String(d.username||"").trim().toLowerCase(),hours=Number(d.hours),users=await this.ctx.storage.get("users")||{},victim=users[target];
  if(!victim)return json({error:"Account not found."},404);
  if(target==="samuel")return json({error:"The administrator account cannot be temporarily banned."},403);
  if(!Number.isFinite(hours)||hours<1||hours>8760)return json({error:"Temporary ban duration must be between 1 and 8760 hours."},400);
  const until=Date.now()+Math.floor(hours*3600000);victim.banned=false;victim.bannedUntil=until;victim.bannedAt=Date.now();victim.bannedBy=currentUser.username;
  await this.ctx.storage.put("users",users);
  const sessionsNow=await this.ctx.storage.get("sessions")||{};for(const k of Object.keys(sessionsNow))if((sessionsNow[k]?.username||"").toLowerCase()===target)delete sessionsNow[k];await this.ctx.storage.put("sessions",sessionsNow);
  const memberships=await this.ctx.storage.get("roomMemberships")||{};for(const room of memberships[target]||[]){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/remove-member",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:victim.username,participantToken:room.participantToken})});}catch{}}delete memberships[target];await this.ctx.storage.put("roomMemberships",memberships);
  const ownedRooms=await this.ctx.storage.get("ownedRooms")||{};for(const room of ownedRooms[target]||[]){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/owner/set-ban",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+room.ownerToken},body:JSON.stringify({banned:true,until})});}catch{}}
  return json({ok:true,username:victim.username,banned:true,bannedUntil:until});
 }
 if(path==="admin/rooms"&&req.method==="GET"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const all=await this.ctx.storage.get("allRooms")||{},mine=await this.ctx.storage.get("ownedRooms")||{};
  for(const [owner,items] of Object.entries(mine))for(const room of items||[])if(!all[room.id])all[room.id]={id:room.id,name:room.name,visibility:room.visibility,owner,createdAt:Date.now()};
  await this.ctx.storage.put("allRooms",all);
  return json({rooms:Object.values(all).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))});
 }
 if(path==="admin/room/rename"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const id=String(d.id||"").trim().toUpperCase(),name=String(d.name||"").trim().slice(0,48);
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id)||!name)return json({error:"A valid room ID and a name of 1–48 characters are required."},400);
  const all=await this.ctx.storage.get("allRooms")||{},room=all[id];if(!room)return json({error:"Room not found."},404);
  const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(id)),changed=await stub.fetch("https://room/admin/rename",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name})});
  if(!changed.ok)return changed;
  room.name=name;all[id]=room;await this.ctx.storage.put("allRooms",all);
  const owned=await this.ctx.storage.get("ownedRooms")||{};for(const key of Object.keys(owned))for(const item of owned[key]||[])if(item.id===id)item.name=name;await this.ctx.storage.put("ownedRooms",owned);
  const invites=await this.ctx.storage.get("invitations")||{};for(const key of Object.keys(invites))for(const invite of invites[key]||[])if(invite.roomId===id)invite.name=name;await this.ctx.storage.put("invitations",invites);
  return json({renamed:true,id,name});
 }
 if(path==="admin/room/delete"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const id=String(d.id||"").trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id))return json({error:"Invalid room ID."},400);
  const all=await this.ctx.storage.get("allRooms")||{};if(!all[id])return json({error:"Room not found."},404);
  const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(id)),deleted=await stub.fetch("https://room/admin/delete",{method:"POST"});
  if(!deleted.ok)return deleted;
  delete all[id];await this.ctx.storage.put("allRooms",all);
  const owned=await this.ctx.storage.get("ownedRooms")||{};for(const key of Object.keys(owned))owned[key]=(owned[key]||[]).filter(x=>x.id!==id);await this.ctx.storage.put("ownedRooms",owned);
  const memberships=await this.ctx.storage.get("roomMemberships")||{};for(const key of Object.keys(memberships))memberships[key]=(memberships[key]||[]).filter(x=>x.id!==id);await this.ctx.storage.put("roomMemberships",memberships);
  const invites=await this.ctx.storage.get("invitations")||{};for(const key of Object.keys(invites))invites[key]=(invites[key]||[]).filter(x=>x.roomId!==id);await this.ctx.storage.put("invitations",invites);
  return json({deleted:true,id});
 }
 if(path==="admin/rename-account"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const oldKey=String(d.username||"").trim().toLowerCase(),newUsername=String(d.newUsername||"").normalize("NFKC").trim(),newKey=newUsername.toLowerCase(),users=await this.ctx.storage.get("users")||{},victim=users[oldKey];
  if(!victim)return json({error:"Account not found."},404);
  if(oldKey==="samuel")return json({error:"The primary administrator username is protected."},403);
  if(!/^[A-Za-z0-9_]{3,20}$/.test(newUsername))return json({error:"New username must be 3–20 letters, numbers or underscores."},400);
  if(Object.keys(users).some(key=>key!==oldKey&&key.normalize("NFKC").toLowerCase()===newKey))return json({error:"That username is already taken."},409);
  const oldName=victim.username;victim.username=newUsername;delete users[oldKey];users[newKey]=victim;await this.ctx.storage.put("users",users);
  const renameValue=value=>typeof value==="string"&&value.toLowerCase()===oldKey?newUsername:value;
  const renameKeyValue=value=>typeof value==="string"&&value.toLowerCase()===oldKey?newKey:value;
  for(const other of Object.values(users)){other.blocked=(other.blocked||[]).map(renameKeyValue);other.allowed=(other.allowed||[]).map(renameKeyValue);}await this.ctx.storage.put("users",users);
  const renameListObject=async storageKey=>{const source=await this.ctx.storage.get(storageKey)||{},next={};for(const [key,value] of Object.entries(source)){const mappedKey=key.toLowerCase()===oldKey?newKey:key;next[mappedKey]=Array.isArray(value)?value.map(renameKeyValue):value;}await this.ctx.storage.put(storageKey,next);};
  await renameListObject("friends");await renameListObject("roomMemberships");
  const sessionsNow=await this.ctx.storage.get("sessions")||{};for(const session of Object.values(sessionsNow))if((session?.username||"").toLowerCase()===oldKey)session.username=newUsername;await this.ctx.storage.put("sessions",sessionsNow);
  const requests=await this.ctx.storage.get("friendRequests")||{},nextRequests={};for(const value of Object.values(requests)){if(value&&typeof value==="object"){value.from=renameValue(value.from);value.to=renameValue(value.to);nextRequests[String(value.to||"").toLowerCase()+":"+String(value.from||"").toLowerCase()]=value;}}await this.ctx.storage.put("friendRequests",nextRequests);
  const invites=await this.ctx.storage.get("invitations")||{},nextInvites={};for(const [key,list] of Object.entries(invites))nextInvites[key.toLowerCase()===oldKey?newKey:key]=(list||[]).map(item=>({...item,owner:renameValue(item.owner)}));await this.ctx.storage.put("invitations",nextInvites);
  const owned=await this.ctx.storage.get("ownedRooms")||{};if(owned[oldKey]){owned[newKey]=owned[oldKey];delete owned[oldKey];}await this.ctx.storage.put("ownedRooms",owned);
  const allRooms=await this.ctx.storage.get("allRooms")||{};for(const room of Object.values(allRooms))if((room.owner||"").toLowerCase()===oldKey)room.owner=newUsername;await this.ctx.storage.put("allRooms",allRooms);
  const direct=await this.ctx.storage.get("directMessages")||{},nextDirect={};for(const [pair,list] of Object.entries(direct)){const renamedPair=pair.split("|").map(renameKeyValue).sort().join("|");for(const message of list||[]){message.from=renameValue(message.from);message.to=renameValue(message.to);}nextDirect[renamedPair]=[...(nextDirect[renamedPair]||[]),...(list||[])].slice(-500);}await this.ctx.storage.put("directMessages",nextDirect);
  const groups=await this.ctx.storage.get("chatGroups")||{};for(const group of Object.values(groups)){group.owner=renameKeyValue(group.owner);group.members=(group.members||[]).map(renameKeyValue);group.admins=(group.admins||[]).map(renameKeyValue);}await this.ctx.storage.put("chatGroups",groups);
  const groupMessages=await this.ctx.storage.get("groupMessages")||{};for(const list of Object.values(groupMessages))for(const message of list||[])message.from=renameValue(message.from);await this.ctx.storage.put("groupMessages",groupMessages);
  const memberships=await this.ctx.storage.get("roomMemberships")||{},renamedInvites=await this.ctx.storage.get("invitations")||{},roomIds=new Set([...(owned[newKey]||[]),...(memberships[newKey]||[]),...(renamedInvites[newKey]||[])].map(x=>x.id||x.roomId).filter(Boolean));
  for(const id of roomIds){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(id));await stub.fetch("https://room/admin/rename-account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({oldName,newName:newUsername})});}catch{}}
  return json({renamed:true,oldUsername:oldName,username:newUsername,accountId:victim.accountId||""});
 }
 if(path==="profile/me"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  const month=new Date().toISOString().slice(0,7),stats=user.codingStats||{},monthly=stats.months?.[month]||{seconds:0,characters:0,lines:0};
  return json({profile:{username:user.username,accountId:user.accountId||"",displayName:user.displayName||user.username,bio:user.bio||"",email:user.email||"",avatarUrl:user.avatarUrl||"",admin:user.role==="admin",twoFactorEnabled:!!user.twoFactor?.enabled,codingStats:{month,monthly,allTime:{seconds:Number(stats.totalSeconds)||0,characters:Number(stats.totalCharacters)||0,lines:Number(stats.totalLines)||0}}}});
 }
 if(path==="profile/view"&&req.method==="GET"){
  const key=String(new URL(req.url).searchParams.get("username")||username||"").toLowerCase(),users=await this.ctx.storage.get("users")||{},user=users[key];
  if(!user||accountBanned(user))return json({error:"Profile not found."},404);
  const month=new Date().toISOString().slice(0,7),stats=user.codingStats||{},monthly=stats.months?.[month]||{seconds:0,characters:0,lines:0};
  return json({profile:{username:user.username,accountId:user.accountId||"",displayName:user.displayName||user.username,bio:user.bio||"",avatarUrl:user.avatarUrl||"",createdAt:user.createdAt,admin:user.role==="admin",codingStats:{month,monthly,allTime:{seconds:Number(stats.totalSeconds)||0,characters:Number(stats.totalCharacters)||0,lines:Number(stats.totalLines)||0}}}});
 }
 if(path==="profile/update"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  const displayName=String(d.displayName??user.displayName??user.username).trim().slice(0,32),bio=String(d.bio??user.bio??"").trim().slice(0,240),email=String(d.email??user.email??"").trim().slice(0,254),avatarUrl=String(d.avatarUrl??user.avatarUrl??"").trim().slice(0,500);
  if(!displayName)return json({error:"Display name cannot be empty."},400);
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Enter a valid email address."},400);
  if(avatarUrl&&(!/^https:\/\//i.test(avatarUrl)))return json({error:"Profile image URL must use HTTPS."},400);
  user.displayName=displayName;user.bio=bio;user.email=email;user.avatarUrl=avatarUrl;await this.ctx.storage.put("users",users);
  return json({saved:true,profile:{username:user.username,displayName,bio,avatarUrl}});
 }
 if(path==="stats/record"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  if(!user||accountBanned(user))return json({error:"Account unavailable."},403);
  const seconds=Math.max(0,Math.min(60,Math.floor(Number(d.seconds)||0)));
  const characters=Math.max(0,Math.min(100000,Math.floor(Number(d.characters)||0)));
  const lines=Math.max(0,Math.min(10000,Math.floor(Number(d.lines)||0)));
  if(!seconds&&!characters&&!lines)return json({recorded:true});
  const now=new Date(),month=now.toISOString().slice(0,7);
  const stats=user.codingStats||(user.codingStats={totalSeconds:0,totalCharacters:0,totalLines:0,months:{}});
  stats.totalSeconds=(Number(stats.totalSeconds)||0)+seconds;
  stats.totalCharacters=(Number(stats.totalCharacters)||0)+characters;
  stats.totalLines=(Number(stats.totalLines)||0)+lines;
  const monthly=stats.months[month]||(stats.months[month]={seconds:0,characters:0,lines:0});
  monthly.seconds=(Number(monthly.seconds)||0)+seconds;
  monthly.characters=(Number(monthly.characters)||0)+characters;
  monthly.lines=(Number(monthly.lines)||0)+lines;
  await this.ctx.storage.put("users",users);
  return json({recorded:true,month,monthly,allTime:{seconds:stats.totalSeconds,characters:stats.totalCharacters,lines:stats.totalLines}});
 }
 if(path==="stats/leaderboard"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required."},401);
  const metric=String(new URL(req.url).searchParams.get("metric")||"seconds");
  const field=metric==="characters"?"totalCharacters":metric==="lines"?"totalLines":"totalSeconds";
  const users=await this.ctx.storage.get("users")||{};
  const entries=Object.values(users).filter(user=>user&&!accountBanned(user)).map(user=>({username:user.username,displayName:user.displayName||user.username,value:Number(user.codingStats?.[field])||0}));
  entries.sort((a,b)=>b.value-a.value||a.username.localeCompare(b.username));
  return json({metric,entries:entries.slice(0,50)});
 }
 if(path==="security/2fa/setup"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()],secret=base32Encode(crypto.getRandomValues(new Uint8Array(20)));
  user.twoFactorPending={secret,createdAt:Date.now()};await this.ctx.storage.put("users",users);
  return json({secret,issuer:"Axolotl Connect",account:user.username,otpauth:"otpauth://totp/Axolotl%20Connect:"+encodeURIComponent(user.username)+"?secret="+secret+"&issuer=Axolotl%20Connect&algorithm=SHA1&digits=6&period=30"});
 }
 if(path==="security/2fa/verify"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()],pending=user.twoFactorPending;
  if(!pending||Date.now()-pending.createdAt>600000||!await verifyTotp(pending.secret,d.code))return json({error:"Invalid or expired authenticator code."},403);
  user.twoFactor={enabled:true,secret:pending.secret,enabledAt:Date.now()};delete user.twoFactorPending;await this.ctx.storage.put("users",users);return json({enabled:true});
 }
 if(path==="security/2fa/disable"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  if(!user.twoFactor?.enabled||!equalHash(await digest(String(d.password||""),user.salt),user.hash)||!await verifyTotp(user.twoFactor.secret,d.code))return json({error:"Password or authenticator code is incorrect."},403);
  delete user.twoFactor;await this.ctx.storage.put("users",users);return json({disabled:true});
 }
 if(path==="account/delete/prepare"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required"},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()],password=String(d.password||"");
  if(!user||password.length>128||!equalHash(await digest(password,user.salt),user.hash))return json({error:"Password verification failed."},403);
  const challenges=await this.ctx.storage.get("deleteChallenges")||{},challenge=rand(24);
  challenges[token]={username:user.username,challenge,expiresAt:Date.now()+300000};
  await this.ctx.storage.put("deleteChallenges",challenges);
  return json({challenge,expiresInSeconds:300,message:"Password verified. Confirm deletion within five minutes."});
 }
 if(path==="account/delete/confirm"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required"},401);
  const challenges=await this.ctx.storage.get("deleteChallenges")||{},pending=challenges[token];
  if(!pending||pending.username.toLowerCase()!==username.toLowerCase()||pending.expiresAt<Date.now()||!equalHash(String(d.challenge||""),pending.challenge)||String(d.confirmation||"")!=="DELETE MY ACCOUNT")return json({error:"Deletion confirmation is invalid or expired. Start again."},403);
  const key=username.toLowerCase(),users=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{},requests=await this.ctx.storage.get("friendRequests")||{},sessionsNow=await this.ctx.storage.get("sessions")||{},invitations=await this.ctx.storage.get("invitations")||{},owned=await this.ctx.storage.get("ownedRooms")||{},allRooms=await this.ctx.storage.get("allRooms")||{},roomMemberships=await this.ctx.storage.get("roomMemberships")||{},direct=await this.ctx.storage.get("directMessages")||{},groups=await this.ctx.storage.get("chatGroups")||{},groupMessages=await this.ctx.storage.get("groupMessages")||{};
  if(!users[key])return json({error:"Account no longer exists."},404);
  for(const room of (roomMemberships[key]||[])){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/remove-member",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:pending.username,participantToken:room.participantToken})});}catch{}}
  delete roomMemberships[key];
  for(const room of (owned[key]||[])){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/delete",{method:"POST",headers:{Authorization:"Bearer "+room.ownerToken}});}catch{}}
  delete owned[key];
  for(const id of Object.keys(allRooms))if((allRooms[id].owner||"").toLowerCase()===key)delete allRooms[id];
  for(const k of Object.keys(friends)){friends[k]=(friends[k]||[]).filter(x=>x!==key);}
  delete friends[key];
  for(const k of Object.keys(requests)){const item=requests[k];if(item&&((item.from||"").toLowerCase()===key||(item.to||"").toLowerCase()===key))delete requests[k];}
  for(const k of Object.keys(sessionsNow))if((sessionsNow[k]?.username||"").toLowerCase()===key)delete sessionsNow[k];
  for(const k of Object.keys(invitations)){invitations[k]=(invitations[k]||[]).filter(x=>(x.owner||"").toLowerCase()!==key);}
  delete invitations[key];
  for(const k of Object.keys(direct)){const pair=k.split("|");if(pair.includes(key))delete direct[k];}
  for(const id of Object.keys(groups)){const group=groups[id];if(!group)continue;group.members=(group.members||[]).filter(x=>x!==key);if(group.owner===key){group.owner=group.members[0]||"";if(group.owner)group.admins=[...new Set([...(group.admins||[]).filter(x=>x!==key),group.owner])];}
   if(group.members.length===0){delete groups[id];delete groupMessages[id];}
  }
  for(const id of Object.keys(groupMessages))groupMessages[id]=(groupMessages[id]||[]).filter(message=>(message.from||"").toLowerCase()!==key);
  delete users[key];delete challenges[token];
  await this.ctx.storage.put("users",users);await this.ctx.storage.put("friends",friends);await this.ctx.storage.put("friendRequests",requests);await this.ctx.storage.put("sessions",sessionsNow);await this.ctx.storage.put("invitations",invitations);await this.ctx.storage.put("ownedRooms",owned);await this.ctx.storage.put("allRooms",allRooms);await this.ctx.storage.put("roomMemberships",roomMemberships);await this.ctx.storage.put("directMessages",direct);await this.ctx.storage.put("chatGroups",groups);await this.ctx.storage.put("groupMessages",groupMessages);await this.ctx.storage.put("deleteChallenges",challenges);
  return json({deleted:true,username:pending.username});
 }
 if(path==="chat/direct/list"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required"},401);
  const messages=await this.ctx.storage.get("directMessages")||{},allUsers=await this.ctx.storage.get("users")||{},items=[];
  for(const id of Object.keys(messages)){const pair=id.split("|");if(!pair.includes(username.toLowerCase()))continue;const peer=pair.find(x=>x!==username.toLowerCase());const list=messages[id]||[];if(peer&&list.length)items.push({username:usersForChatName(peer,allUsers),lastMessage:list[list.length-1]});}
  return json({conversations:items});
 }
 if(path==="chat/direct/history"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required"},401);
  const peerKey=String(new URL(req.url).searchParams.get("with")||"").toLowerCase(),allUsers=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{};
  if(!allUsers[peerKey]||!(friends[username.toLowerCase()]||[]).includes(peerKey))return json({error:"You can message friends only."},403);
  const id=[username.toLowerCase(),peerKey].sort().join("|"),messages=await this.ctx.storage.get("directMessages")||{};
  return json({messages:(messages[id]||[]).slice(-100),with:allUsers[peerKey].username});
 }
 if(path==="chat/direct/send"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required"},401);
  const peerKey=String(d.to||"").trim().toLowerCase(),text=String(d.text||"").trim(),allUsers=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{},me=allUsers[username.toLowerCase()],peer=allUsers[peerKey];
  if(!peer||peerKey===username.toLowerCase()||!(friends[username.toLowerCase()]||[]).includes(peerKey))return json({error:"You can message friends only."},403);
  if((me.blocked||[]).includes(peerKey)||(peer.blocked||[]).includes(username.toLowerCase()))return json({error:"Messaging is unavailable because one account has blocked the other."},403);
  if(!text||text.length>2000)return json({error:"Messages must contain 1–2000 characters."},400);
  const id=[username.toLowerCase(),peerKey].sort().join("|"),messages=await this.ctx.storage.get("directMessages")||{},list=messages[id]||[];
  list.push({id:rand(12),from:me.username,to:peer.username,text,createdAt:Date.now()});messages[id]=list.slice(-500);await this.ctx.storage.put("directMessages",messages);
  return json({sent:true,message:list[list.length-1]},201);
 }
 if(path==="chat/groups/list"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required"},401);
  const groups=await this.ctx.storage.get("chatGroups")||{},allUsers=await this.ctx.storage.get("users")||{};
  return json({groups:Object.values(groups).filter(g=>(g.members||[]).includes(username.toLowerCase())).map(g=>({id:g.id,name:g.name,owner:g.owner,members:g.members.map(k=>usersForChatName(k,allUsers)),memberCount:g.members.length}))});
 }
 if(path==="chat/groups/create"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required"},401);
  const key=username.toLowerCase(),allUsers=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{},requested=Array.isArray(d.members)?d.members:[],members=[key];
  for(const value of requested){const target=String(value||"").trim().toLowerCase();if(target&&target!==key&&(friends[key]||[]).includes(target)&&allUsers[target]&&!members.includes(target))members.push(target);}
  if(members.length<2)return json({error:"Add at least one existing friend to create a group."},400);
  const id=rand(12),name=String(d.name||"Group chat").trim().slice(0,48)||"Group chat",groups=await this.ctx.storage.get("chatGroups")||{};
  groups[id]={id,name,owner:key,admins:[key],members,createdAt:Date.now()};await this.ctx.storage.put("chatGroups",groups);
  return json({group:{id,name,members:members.map(k=>allUsers[k].username)}},201);
 }
 if(path.startsWith("chat/groups/")){
  if(!username)return json({error:"Sign in required"},401);
  const parts=path.split("/"),id=parts[2],action=parts[3]||"messages",groups=await this.ctx.storage.get("chatGroups")||{},group=groups[id],key=username.toLowerCase();
  if(!group||!(group.members||[]).includes(key))return json({error:"Group not found or you are not a member."},404);
  if(action==="messages"&&req.method==="GET"){const all=await this.ctx.storage.get("groupMessages")||{},allUsers=await this.ctx.storage.get("users")||{};return json({group:{id:group.id,name:group.name,members:(group.members||[]).map(k=>usersForChatName(k,allUsers))},messages:(all[id]||[]).slice(-100)});}
  if(action==="send"&&req.method==="POST"){const text=String(d.text||"").trim();if(!text||text.length>2000)return json({error:"Messages must contain 1–2000 characters."},400);const all=await this.ctx.storage.get("groupMessages")||{},list=all[id]||[];const message={id:rand(12),from:username,text,createdAt:Date.now()};list.push(message);all[id]=list.slice(-1000);await this.ctx.storage.put("groupMessages",all);return json({sent:true,message},201);}
  if(action==="add"&&req.method==="POST"){if(!(group.admins||[]).includes(key))return json({error:"Only group admins can add members."},403);const target=String(d.username||"").trim().toLowerCase(),allUsers=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{};if(!allUsers[target]||!(friends[key]||[]).includes(target))return json({error:"You can add friends only."},403);group.members=[...new Set([...group.members,target])];await this.ctx.storage.put("chatGroups",groups);return json({added:true});}
  if(action==="rename"&&req.method==="POST"){if(!(group.admins||[]).includes(key))return json({error:"Only group admins can rename this chat."},403);group.name=String(d.name||"").trim().slice(0,48)||group.name;await this.ctx.storage.put("chatGroups",groups);return json({renamed:true,name:group.name});}
  if(action==="leave"&&req.method==="POST"){group.members=group.members.filter(x=>x!==key);group.admins=(group.admins||[]).filter(x=>x!==key);if(group.owner===key){group.owner=group.members[0]||"";if(group.owner)group.admins=[...new Set([...group.admins,group.owner])];}if(!group.members.length){delete groups[id];const all=await this.ctx.storage.get("groupMessages")||{};delete all[id];await this.ctx.storage.put("groupMessages",all);}await this.ctx.storage.put("chatGroups",groups);return json({left:true});}
 }

 if(path.startsWith("friends/")){if(!username)return json({error:"Sign in required"},401);const users=await this.ctx.storage.get("users")||{},key=username.toLowerCase(),me=users[key],target=String(d.username||"").toLowerCase();if(path==="friends/request"&&req.method==="POST"){if(!users[target]||target===key)return json({error:"User not found"},404);const reqs=await this.ctx.storage.get("friendRequests")||{};reqs[target+":"+key]={from:username,to:users[target].username,status:"pending"};await this.ctx.storage.put("friendRequests",reqs);return json({status:"pending"});}
 if(path==="friends/accept"&&req.method==="POST"){const reqs=await this.ctx.storage.get("friendRequests")||{},k=key+":"+target;if(!reqs[k])return json({error:"Friend request not found"},404);const friends=await this.ctx.storage.get("friends")||{};friends[key]=[...new Set([...(friends[key]||[]),target])];friends[target]=[...new Set([...(friends[target]||[]),key])];delete reqs[k];await this.ctx.storage.put("friends",friends);await this.ctx.storage.put("friendRequests",reqs);return json({status:"friends"});}
 if(path==="friends/list"){const friends=await this.ctx.storage.get("friends")||{},reqs=await this.ctx.storage.get("friendRequests")||{};return json({friends:(friends[key]||[]).map(k=>users[k]?.username).filter(Boolean),incoming:Object.values(reqs).filter(x=>x.to.toLowerCase()===key)});}
 if(path==="friends/block"||path==="friends/allow"){if(!target||!users[target])return json({error:"User not found"},404);const field=path.endsWith("block")?"blocked":"allowed";me[field]=[...new Set([...(me[field]||[]),target])];if(field==="blocked")me.allowed=(me.allowed||[]).filter(x=>x!==target);else me.blocked=(me.blocked||[]).filter(x=>x!==target);await this.ctx.storage.put("users",users);return json({status:field});}}
 // Room endpoints share this Durable Object class with the account registry.
 if(path==="init"&&req.method==="POST"){if(await this.ctx.storage.get("meta"))return json({error:"Room exists"},409);await this.ctx.storage.put("meta",{...d,createdAt:Date.now(),files:{},participants:{}});return json({ok:true});}
 const meta=await this.ctx.storage.get("meta");if(!meta)return json({error:"Room not found"},404);
 if(path==="admin/rename"&&req.method==="POST"){if(auth(req)!==meta.ownerToken)return json({error:"Only the room owner can rename this room."},403);const name=String(d.name||"").trim().slice(0,48);if(!name)return json({error:"Room name is required."},400);meta.name=name;await this.ctx.storage.put("meta",meta);return json({renamed:true,name});}
 if(path==="admin/rename-account"&&req.method==="POST"){const oldName=String(d.oldName||"").toLowerCase(),newName=String(d.newName||"").trim();if(String(meta.owner||"").toLowerCase()===oldName)meta.owner=newName;meta.pendingInvites=(meta.pendingInvites||[]).map(x=>String(x).toLowerCase()===oldName?newName.toLowerCase():x);meta.invited=(meta.invited||[]).map(x=>String(x).toLowerCase()===oldName?newName.toLowerCase():x);const peers=await this.ctx.storage.get("participants")||{};for(const peer of Object.values(peers))if(String(peer.username||"").toLowerCase()===oldName)peer.username=newName;await this.ctx.storage.put("participants",peers);await this.ctx.storage.put("meta",meta);for(const ws of this.ctx.getWebSockets()){const attachment=ws.deserializeAttachment()||{};if(String(attachment.username||"").toLowerCase()===oldName){attachment.username=newName;ws.serializeAttachment(attachment);}}this.broadcast({type:"presence",participants:this.participants()});return json({renamed:true});}
 if(path==="admin/delete"&&req.method==="POST"){await this.ctx.storage.deleteAll();for(const ws of this.ctx.getWebSockets())try{ws.close(4004,"Room deleted by administrator");}catch{}return json({deleted:true});}
 if(path==="info"&&req.method==="GET")return json({id:meta.id,name:meta.name,owner:meta.owner,visibility:meta.visibility});
 if(path==="invite"&&req.method==="POST"){if(d.owner!==meta.owner)return json({error:"Only the original owner can invite users."},403);const target=String(d.target||"").trim();if(!/^[A-Za-z0-9_]{3,20}$/.test(target))return json({error:"Invalid username"},400);meta.pendingInvites=[...new Set([...(meta.pendingInvites||[]),target.toLowerCase()])];await this.ctx.storage.put("meta",meta);return json({pending:true});}
 if(path==="invite/accept"&&req.method==="POST"){const target=String(d.target||"").toLowerCase();if(!(meta.pendingInvites||[]).includes(target))return json({error:"Invitation not found"},404);meta.pendingInvites=meta.pendingInvites.filter(x=>x!==target);meta.invited=[...new Set([...(meta.invited||[]),target])];await this.ctx.storage.put("meta",meta);return json({accepted:true});}
 if(path==="join"&&req.method==="POST"){const username=String(d.username||"");if(!username)return json({error:"Login required"},401);const invited=meta.invited||[],visitor=username.toLowerCase(),passwordAuthorized=!!meta.passwordHash&&await digest(String(d.password||""),meta.passwordSalt||"")===meta.passwordHash;const accessStub=this.env.ROOMS.get(this.env.ROOMS.idFromName("__axolotl_connect_accounts_v2"));const check=await accessStub.fetch("https://global/rooms/canjoin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,owner:meta.owner,visibility:meta.visibility,passwordAuthorized:passwordAuthorized||invited.includes(visitor)})});const allowed=await check.json();if(!allowed.allowed)return json({error:allowed.reason==="blocked"?"The room owner has blocked this account.":allowed.reason==="not_whitelisted"?"The room owner has not whitelisted this account.":allowed.reason==="friends_only"?"This room is for friends only.":"Room access denied."},403);if(meta.owner!==username&&meta.visibility==="private"&&!invited.includes(visitor)&&!passwordAuthorized&&!allowed.whitelisted)return json({error:meta.passwordHash?"A correct room password or owner whitelist entry is required.":"Private room: the owner must whitelist or invite your account."},403);const participants=await this.ctx.storage.get("participants")||{};const participantToken=rand(32),color=["#ff6b6b","#4dabf7","#51cf66","#ffd43b","#cc5de8","#20c997","#ff922b","#f06595"][Object.keys(participants).length%8];participants[participantToken]={username,color,joinedAt:Date.now()};await this.ctx.storage.put("participants",participants);return json({participantToken,roomId:meta.id,name:meta.name,project:await this.ctx.storage.get("project")||{}});}
 if(path==="ws"&&req.headers.get("Upgrade")==="websocket"){const t=auth(req),participants=await this.ctx.storage.get("participants")||{},peer=participants[t];if(peer&&Date.now()-peer.joinedAt>604800000)return new Response("Session expired",{status:401});if(!peer&&(t!==meta.ownerToken||(meta.ownerBanned&&(!meta.ownerBannedUntil||Date.now()<meta.ownerBannedUntil))))return new Response("Unauthorized",{status:401});const pair=new WebSocketPair(),client=pair[0],server=pair[1];this.ctx.acceptWebSocket(server);server.serializeAttachment(peer||{username:meta.owner,color:"#b197fc",owner:true});server.send(JSON.stringify({type:"connected",participants:this.participants(),project:await this.ctx.storage.get("project")||{}}));this.broadcast({type:"presence",participants:this.participants()});return new Response(null,{status:101,webSocket:client});}
 if(path==="data"&&req.method==="GET"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if((access===meta.ownerToken&&meta.ownerBanned&&(!meta.ownerBannedUntil||Date.now()<meta.ownerBannedUntil))||(access!==meta.ownerToken&&!participants[access]))return json({error:"Room membership required"},401);return json({room:{id:meta.id,name:meta.name,visibility:meta.visibility,owner:meta.owner},project:await this.ctx.storage.get("project")||{}});}

 if(path==="files/list"&&req.method==="GET"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if(access!==meta.ownerToken&&!participants[access])return json({error:"Room membership required"},401);const files=await this.ctx.storage.get("sharedFiles")||{};return json({files:Object.values(files).filter(file=>file.complete).map(({id,name,size,contentType,createdAt,uploadedBy})=>({id,name,size,contentType,createdAt,uploadedBy}))});}
 if(path==="files/start"&&req.method==="POST"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if(access!==meta.ownerToken&&!participants[access])return json({error:"Room membership required"},401);const name=String(d.name||"").trim().split("/").join("_").split(String.fromCharCode(92)).join("_").slice(0,120),size=Number(d.size)||0,contentType=String(d.contentType||"application/octet-stream").slice(0,120);if(!name||size<1||size>10485760)return json({error:"Choose a file smaller than 10 MB."},400);const id=rand(12),shared=await this.ctx.storage.get("sharedFiles")||{};shared[id]={id,name,size,contentType,createdAt:Date.now(),uploadedBy:participants[access]?.username||meta.owner,chunkCount:Math.ceil(size/49152),complete:false};await this.ctx.storage.put("sharedFiles",shared);return json({fileId:id,chunkSize:49152,chunkCount:shared[id].chunkCount});}
 if(path.startsWith("files/chunk/")&&req.method==="POST"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if(access!==meta.ownerToken&&!participants[access])return json({error:"Room membership required"},401);const parts=path.split("/"),fileId=parts[2],index=Number(parts[3]),shared=await this.ctx.storage.get("sharedFiles")||{},file=shared[fileId];if(!file||file.complete||!Number.isInteger(index)||index<0||index>=file.chunkCount)return json({error:"Invalid file chunk."},400);const encoded=String(d.data||"");if(!encoded||encoded.length>70000)return json({error:"Invalid chunk size."},400);const binary=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),expected=index===file.chunkCount-1?file.size-index*49152:49152;if(binary.length!==expected)return json({error:"File chunk length mismatch."},400);await this.ctx.storage.put("shared_file_"+fileId+"_"+index,binary);return json({stored:true,index});}
 if(path==="files/finish"&&req.method==="POST"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if(access!==meta.ownerToken&&!participants[access])return json({error:"Room membership required"},401);const shared=await this.ctx.storage.get("sharedFiles")||{},file=shared[String(d.fileId||"")];if(!file)return json({error:"File upload not found."},404);for(let i=0;i<file.chunkCount;i++)if(!await this.ctx.storage.get("shared_file_"+file.id+"_"+i))return json({error:"Upload incomplete; missing chunk "+i+"."},409);file.complete=true;await this.ctx.storage.put("sharedFiles",shared);this.broadcast({type:"shared_file",payload:{id:file.id,name:file.name,size:file.size,uploadedBy:file.uploadedBy}});return json({uploaded:true,file:{id:file.id,name:file.name,size:file.size,contentType:file.contentType}});}
 if(path.startsWith("files/get/")&&req.method==="GET"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if(access!==meta.ownerToken&&!participants[access])return json({error:"Room membership required"},401);const parts=path.split("/"),fileId=parts[2],index=Number(parts[3]),shared=await this.ctx.storage.get("sharedFiles")||{},file=shared[fileId];if(!file||!file.complete||!Number.isInteger(index)||index<0||index>=file.chunkCount)return json({error:"File chunk not found."},404);const binary=await this.ctx.storage.get("shared_file_"+fileId+"_"+index);if(!binary)return json({error:"File chunk missing."},404);let raw="";for(const b of new Uint8Array(binary))raw+=String.fromCharCode(b);return json({data:btoa(raw),index,total:file.chunkCount});}
 if(path==="files/delete"&&req.method==="POST"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if(access!==meta.ownerToken&&!participants[access])return json({error:"Room membership required"},401);const shared=await this.ctx.storage.get("sharedFiles")||{},file=shared[String(d.fileId||"")];if(!file)return json({error:"File not found."},404);if(file.uploadedBy!==participants[access]?.username&&participants[access]?.username!==meta.owner&&access!==meta.ownerToken)return json({error:"Only the uploader or room owner can delete this file."},403);for(let i=0;i<file.chunkCount;i++)await this.ctx.storage.delete("shared_file_"+file.id+"_"+i);delete shared[file.id];await this.ctx.storage.put("sharedFiles",shared);return json({deleted:true});}
 if(path==="remove-member"&&req.method==="POST"){const participants=await this.ctx.storage.get("participants")||{},entry=participants[d.participantToken];if(entry&&entry.username.toLowerCase()===String(d.username||"").toLowerCase()){delete participants[d.participantToken];await this.ctx.storage.put("participants",participants);this.broadcast({type:"presence",participants:this.participants()});}return json({removed:true});}
 if(path==="owner/set-ban"&&req.method==="POST"){if(auth(req)!==meta.ownerToken)return json({error:"Only the room owner can change this access state."},403);meta.ownerBanned=!!d.banned;meta.ownerBannedUntil=meta.ownerBanned?Number(d.until)||0:0;await this.ctx.storage.put("meta",meta);if(meta.ownerBanned)for(const ws of this.ctx.getWebSockets()){const attachment=ws.deserializeAttachment()||{};if(attachment.owner)try{ws.close(4003,"Account banned");}catch{}}return json({updated:true,banned:meta.ownerBanned,bannedUntil:meta.ownerBannedUntil||0});}
 if(path==="delete"&&req.method==="POST"){if(auth(req)!==meta.ownerToken||meta.ownerBanned)return json({error:"Only an active room owner can delete this room."},403);await this.ctx.storage.deleteAll();return json({deleted:true});}
 return json({error:"Not found"},404);
 }
 async webSocketMessage(ws,msg){const a=ws.deserializeAttachment()||{};let d;try{d=JSON.parse(typeof msg==="string"?msg:new TextDecoder().decode(msg));}catch{return;}if(!d||typeof d.type!=="string")return;if(JSON.stringify(d).length>65536){ws.close(1009,"Too large");return;}const allowed=["edit","cursor","presence","file_create","file_delete","folder_create","snapshot"];if(!allowed.includes(d.type))return;const seq=(await this.ctx.storage.get("seq")||0)+1;await this.ctx.storage.put("seq",seq);if(["file_create","file_delete","folder_create","snapshot","edit"].includes(d.type)){const docs=await this.ctx.storage.get("project")||{};if(d.type==="snapshot"&&typeof d.payload?.text==="string"){const path=String(d.payload.path||"main.trg");docs[path]={type:"file",content:d.payload.text,updatedAt:Date.now()};}if(d.type==="edit"&&typeof d.payload?.path==="string"&&typeof d.payload?.text==="string")docs[d.payload.path]={type:"file",content:d.payload.text,updatedAt:Date.now()};if(d.type==="file_create"&&typeof d.payload?.path==="string")docs[d.payload.path]={type:"file",content:String(d.payload.text||""),updatedAt:Date.now()};if(d.type==="folder_create"&&typeof d.payload?.path==="string")docs[d.payload.path]={type:"folder",updatedAt:Date.now()};if(d.type==="file_delete"&&typeof d.payload?.path==="string")delete docs[d.payload.path];await this.ctx.storage.put("project",docs);}const packet={type:d.type,sequence:seq,sender:a.username,color:a.color||"#b197fc",payload:d.payload};for(const peer of this.ctx.getWebSockets())if(peer!==ws)try{peer.send(JSON.stringify(packet));}catch{}}
 async webSocketClose(ws){this.broadcast({type:"presence",participants:this.participants()});}
 async webSocketError(ws){try{ws.close();}catch{}}
 participants(){return this.ctx.getWebSockets().map(w=>w.deserializeAttachment()).filter(Boolean).map(x=>({username:x.username,color:x.color}));}
 broadcast(v){for(const w of this.ctx.getWebSockets())try{w.send(JSON.stringify(v));}catch{}}
 async alarm(){}
}