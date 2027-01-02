function equalHash(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function usersForChatName(key,users){return users?.[key]?.username||key;}
function accountBanned(user){return !!user&&(user.banned===true||Number(user.bannedUntil||0)>Date.now());}
export function leaderboardValue(user,metric){if(metric==="roomJoins")return Number(user?.roomStats?.totalJoins)||0;const field=metric==="characters"?"totalCharacters":metric==="lines"?"totalLines":"totalSeconds";return Number(user?.codingStats?.[field])||0;}
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Cache-Control":"no-store"};
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{"Content-Type":"application/json; charset=utf-8",...CORS}});

const ADMIN_BOOTSTRAP_CUTOFF=1798422000000;
const CONNECT_APP_HTML=`<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="theme-color" content="#0f0b1a"><title>Axolotl Connect</title><style>
:root{color-scheme:dark;--bg:#0f0b1a;--panel:#1b1428;--tile:#2a1f3d;--line:#46335f;--muted:#b4a5cd;--accent:#c5a5ff}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:#fff;font:16px system-ui,Arial}header{position:sticky;top:0;background:#130e20;border-bottom:1px solid var(--line);padding:16px;display:flex;justify-content:space-between}h1{font-size:22px;margin:0}h2{font-size:19px;margin:0 0 10px}main{padding:15px;max-width:760px;margin:auto}.card{background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:15px;margin-bottom:13px}.muted,.small{color:var(--muted)}.small{font-size:12px}.tile{display:block;width:100%;text-align:left;background:var(--tile);color:white;border:0;border-radius:8px;padding:14px;margin:8px 0;font:600 15px system-ui}.primary{background:#65439a}.danger{background:#592d45}.field{width:100%;background:#100c19;color:white;border:1px solid var(--line);border-radius:8px;padding:13px;margin:6px 0 10px;font:16px system-ui}.nav{display:flex;gap:7px;overflow:auto;padding:10px;background:#171022}.nav button{white-space:nowrap;background:var(--tile);color:white;border:0;border-radius:20px;padding:9px 13px}.admin-user-list>summary{cursor:pointer;list-style:none;user-select:none}.admin-user-list>summary::-webkit-details-marker{display:none}.admin-user-list[open]>summary::after{content:" · TAP TO HIDE";font-size:11px;color:var(--muted)}.hidden{display:none}.notice{padding:10px;background:#39264b;border-radius:8px;margin:8px 0}.error{background:#492331}.count{float:right;color:#d7c1ff;font-size:13px}.chatbox{height:45vh;overflow:auto;border:1px solid var(--line);padding:8px}.msg{padding:10px;background:var(--tile);border-radius:8px;margin:7px 0;overflow-wrap:anywhere}.mine{margin-left:10%;background:#493166}
</style></head><body><header><h1>AXOLOTL CONNECT</h1><span id="who" class="small"></span></header><nav id="nav" class="nav hidden"></nav><main id="app">Loading…</main>
<script>
(function(){
"use strict";
var app=document.getElementById("app"),nav=document.getElementById("nav"),who=document.getElementById("who"),token="",username="",admin=false,active=null,poll=null,roomPoll=null,leaderboardPoll=null,pendingAuth=null,pendingDeleteRoom="",nativeBridge=window.Axolotl||window.TRG;
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function field(id,ph,type,max){return '<input class="field" id="'+id+'" placeholder="'+esc(ph)+'" type="'+(type||"text")+'"'+(max?' maxlength="'+max+'"':"")+'>';}
function btn(label,action,cls){return '<button class="tile '+(cls||"")+'" data-action="'+esc(action)+'">'+label+'</button>';}
function note(s,bad){return '<div class="notice '+(bad?"error":"")+'">'+esc(s)+'</div>';}
function v(id){return document.getElementById(id)?document.getElementById(id).value:"";}
async function api(path,method,data){var r=await fetch("/api/"+path,{method:method||"GET",headers:{"Accept":"application/json","Authorization":token?"Bearer "+token:"",...(data?{"Content-Type":"application/json"}:{})},body:data?JSON.stringify(data):undefined,cache:"no-store"});var j={};try{j=await r.json();}catch(e){}if(!r.ok)throw Error(j.error||"Request failed ("+r.status+")");return j;}
function navBuild(){nav.classList.remove("hidden");nav.innerHTML=["HOME","ROOMS","CREATE","JOIN","PROFILE","LEADERBOARD","FRIENDS","MESSAGES","FILES","SETTINGS"].map(function(x){return '<button data-nav="'+x+'">'+x+'</button>';}).join("")+(admin?'<button data-nav="ADMIN">ADMIN</button>':"");}
function login(message){nav.classList.add("hidden");who.textContent="";app.innerHTML='<section class="card"><h2>Sign in to Axolotl Connect</h2><p class="muted">Use your account or create one.</p>'+(message?note(message,true):"")+'<form id="loginForm">'+field("username","Username")+field("password","Password","password")+'<div id="totpBox" class="hidden">'+field("totp","6-digit authenticator code")+'</div><button class="tile primary" type="submit">SIGN IN</button><button class="tile" type="button" id="register">CREATE ACCOUNT</button></form><p class="small">Username: 3–20 letters, numbers or underscores. Password: at least 10 characters.</p></section>';}
async function auth(register){var u=v("username").trim(),p=v("password");if(!/^[A-Za-z0-9_]{3,20}$/.test(u)||p.length<10)throw Error("Check your username and password length.");var d={username:u,password:p};if(v("totp"))d.totp=v("totp").trim();if(register)await api("auth/register","POST",d);var r=await api("auth/login","POST",d);if(r.twoFactorRequired&&!d.totp){pendingAuth=d;app.innerHTML='<section class="card"><h2>TWO-FACTOR VERIFICATION</h2><p class="muted">Enter the current code from your authenticator app.</p>'+field("totp","6-digit authenticator code")+btn("VERIFY & SIGN IN","2fa-login","primary")+btn("CANCEL","logout")+"</section>";return;}await finishAuth(r,u);}
async function finishAuth(r,u){token=r.token;username=r.username||u;admin=!!r.admin;if(!token)throw Error("No login token was returned.");if(username.toLowerCase()==="samuel"){try{await api("admin/bootstrap","POST",{});}catch(e){}}try{var id=await api("auth/identity");admin=!!id.admin;}catch(e){}if(nativeBridge)nativeBridge.saveSession(token,username,r.accountId||"",admin);navBuild();home();}
async function home(){if(!token)return login();who.textContent=username+(admin?" · ADMIN":"");var activity="",cfg=null;try{var results=await Promise.all([api("rooms/list"),api("connect/config")]),rooms=results[0].rooms||[];cfg=results[1];var players=rooms.reduce(function(n,x){return n+(Number(x.participantCount)||0);},0);activity=players+" players online · "+rooms.filter(function(x){return Number(x.participantCount)>0;}).length+" active rooms";}catch(e){}var labels={profile:"MY PROFILE",admin:"ADMIN PANEL",friends:"FRIENDS & REQUESTS",messages:"DIRECT & GROUP MESSAGES",create_room:"CREATE ROOM",rooms:"AVAILABLE ROOMS",join_room:"JOIN ROOM BY ID",project_files:"PROJECT FILES",manage_account:"ACCOUNT SETTINGS & SECURITY",leave_room:"LEAVE CURRENT ROOM",leaderboard:"GLOBAL LEADERBOARD",logout:"SIGN OUT"};var actions={profile:"profile",admin:"admin",friends:"friends",messages:"messages",create_room:"create",rooms:"rooms",join_room:"join",project_files:"files",manage_account:"settings",leave_room:"leave-room",leaderboard:"leaderboard",logout:"logout"};var menu=(cfg&&Array.isArray(cfg.menu)?cfg.menu:[]).filter(function(x){return x&&x.enabled!==false&&actions[x.id]&&(x.id!=="admin"||admin);});if(!menu.length)menu=[{id:"rooms"},{id:"create_room"},{id:"join_room"},{id:"leave_room"},{id:"profile"},{id:"friends"},{id:"messages"},{id:"project_files"},{id:"manage_account"},{id:"logout"}];if(!menu.some(function(x){return x.id==="leaderboard";}))menu.splice(Math.min(3,menu.length),0,{id:"leaderboard"});app.innerHTML='<section class="card"><h2>Welcome, '+esc(username)+'</h2><p class="muted">Axolotl Connect · '+esc(activity)+'</p>'+(cfg&&cfg.announcement?note(cfg.announcement):"")+'</section><section class="card"><h2>Connect</h2>'+menu.map(function(x){return btn(esc(x.label||labels[x.id]||x.id),actions[x.id],x.id==="logout"?"danger":"");}).join("")+'</section>';}
async function refreshRoomList(){var list=document.getElementById("roomlist");if(!list)return;try{var r=await api("rooms/list");if(!document.getElementById("roomlist"))return;list.innerHTML=(r.rooms||[]).map(function(x){return '<button class="tile" data-room="'+esc(x.id)+'"><b>'+esc(x.name||"Axolotl Project")+'</b><span class="count">'+(Number(x.participantCount)||0)+' ONLINE</span><br><span class="small">'+esc(x.id)+' · '+esc(String(x.visibility||"private").toUpperCase())+(x.ownerToken?" · OWNER":"")+'</span></button>';}).join("")||'<p class="muted">No rooms available.</p>';}catch(e){var target=document.getElementById("roomlist");if(target)target.innerHTML=note(e.message,true);}}
async function rooms(){if(roomPoll){clearInterval(roomPoll);roomPoll=null;}app.innerHTML='<section class="card"><h2>AVAILABLE ROOMS</h2><p class="muted">Player counts refresh automatically.</p><div id="roomlist">Loading…</div>'+btn("REFRESH","rooms")+btn("BACK","home")+'</section>';await refreshRoomList();roomPoll=setInterval(refreshRoomList,5000);}
function create(){app.innerHTML='<section class="card"><h2>CREATE ROOM</h2>'+field("roomName","Room name (1–16 characters)","text",16)+'<p class="small">Room names can contain up to 16 characters.</p><select class="field" id="visibility"><option value="public">Public</option><option value="friends">Friends</option><option value="private">Private</option></select>'+field("roomPassword","Optional private-room password","password")+'<p class="small">Private rooms can use a password or whitelist.</p>'+btn("CREATE","create-submit","primary")+btn("CANCEL","home")+'</section>';}
async function createSubmit(){var roomName=v("roomName").trim()||"Axolotl Project";if(roomName.length>16)throw Error("Room names must be 16 characters or fewer.");var r=await api("rooms","POST",{name:roomName,visibility:v("visibility"),password:v("roomPassword")});if(nativeBridge)nativeBridge.joinRoom(r.roomId,v("roomPassword"));home();}
function join(){app.innerHTML='<section class="card"><h2>JOIN ROOM</h2>'+field("roomId","8-character room ID")+field("joinPassword","Room password (if required)","password")+btn("JOIN","join-submit","primary")+btn("CANCEL","home")+'</section>';}
function joinSubmit(){var id=v("roomId").trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id))throw Error("Enter a valid 8-character room ID.");if(nativeBridge)nativeBridge.joinRoom(id,v("joinPassword"));}
function statTime(seconds){seconds=Math.max(0,Number(seconds)||0);var h=Math.floor(seconds/3600),m=Math.floor((seconds%3600)/60);return h?h+"h "+m+"m":m+"m";}
async function profile(){var r=await api("profile/me"),p=r.profile||{},s=p.codingStats||{},m=s.monthly||{},a=s.allTime||{},roomStats=p.roomStats||{};app.innerHTML='<section class="card"><h2>MY PROFILE</h2><p class="small">ACCOUNT ID · '+esc(p.accountId||"Assigning…")+'</p><h3>ROOM PARTICIPATION</h3><div class="tile">SUCCESSFUL ROOM JOINS · '+(Number(roomStats.totalJoins)||0).toLocaleString()+'</div><h3>APP ACTIVITY THIS MONTH · '+esc(s.month||"Current month")+'</h3><div class="tile">APP TIME · '+statTime(m.seconds)+'</div><div class="tile">CHARACTERS WRITTEN · '+(Number(m.characters)||0).toLocaleString()+'</div><div class="tile">LINES WRITTEN · '+(Number(m.lines)||0).toLocaleString()+'</div><h3>ALL-TIME TOTALS</h3><div class="tile">TIME CODED · '+statTime(a.seconds)+'</div><div class="tile">CHARACTERS WRITTEN · '+(Number(a.characters)||0).toLocaleString()+'</div><div class="tile">LINES WRITTEN · '+(Number(a.lines)||0).toLocaleString()+'</div><p class="small">App time counts while Axolotl Studio is open in the foreground; background time is excluded.</p>'+field("displayName","Display name")+field("email","Private email","email")+field("avatarUrl","Avatar HTTPS URL")+'<textarea class="field" id="bio" maxlength="240" placeholder="About me"></textarea>'+btn("SAVE PROFILE","profile-save","primary")+btn("BACK","home")+'</section>';["displayName","email","avatarUrl","bio"].forEach(function(k){document.getElementById(k).value=p[k]||"";});}
async function leaderboard(){if(leaderboardPoll){clearInterval(leaderboardPoll);leaderboardPoll=null;}var results=await Promise.all([api("stats/leaderboard?metric=seconds"),api("stats/leaderboard?metric=characters"),api("stats/leaderboard?metric=lines"),api("stats/leaderboard?metric=roomJoins")]);function rows(data,format){return (data.entries||[]).slice(0,10).map(function(x,i){return '<div class="tile"><b>#'+(i+1)+' · '+esc(x.displayName||x.username)+'</b><br><span class="small">'+esc(x.username)+' · '+format(x.value)+'</span></div>';}).join("")||'<p class="muted">No activity recorded yet. New activity will appear here.</p>';}var number=function(n){return (Number(n)||0).toLocaleString();};app.innerHTML='<section class="card" id="leaderboardCard"><h2>GLOBAL LEADERBOARD</h2><p class="small">Top 10 accounts in each category. Rankings use foreground Axolotl Studio time, characters typed in the editor, lines inserted, and successful room joins. Banned accounts are excluded.</p><h3>APP TIME</h3>'+rows(results[0],statTime)+'<h3>CHARACTERS WRITTEN</h3>'+rows(results[1],number)+'<h3>LINES WRITTEN</h3>'+rows(results[2],number)+'<h3>ROOM PARTICIPATION · JOIN SESSIONS</h3>'+rows(results[3],number)+'<p class="small">Room participation counts successful joins from this update onward. It is not a measure of time spent in a room. Axolotl Connect does not currently have a wins or match-results system, so no wins are fabricated.</p>'+btn("REFRESH","leaderboard")+btn("BACK","home")+'</section>';leaderboardPoll=setInterval(function(){if(document.getElementById("leaderboardCard"))leaderboard().catch(function(){});else{clearInterval(leaderboardPoll);leaderboardPoll=null;}},15000);}

async function profileSave(){await api("profile/update","POST",{displayName:v("displayName"),email:v("email"),avatarUrl:v("avatarUrl"),bio:v("bio")});home();}
async function friends(){app.innerHTML='<section class="card"><h2>FRIENDS & REQUESTS</h2>'+field("friendName","Username to add")+btn("SEND FRIEND REQUEST","friend-add")+'<div id="friendlist">Loading…</div>'+btn("BACK","home")+'</section>';var r=await api("friends/list");document.getElementById("friendlist").innerHTML='<h3>FRIENDS · '+(r.friends||[]).length+'</h3>'+((r.friends||[]).map(function(x){return '<div class="tile">'+esc(x)+btn("UNFRIEND","unfriend:"+x,"danger")+'</div>';}).join("")||'<p class="muted">No friends yet.</p>')+'<h3>INCOMING REQUESTS</h3>'+((r.incoming||[]).map(function(x){return btn("ACCEPT · "+esc(x.from),"accept:"+x.from);}).join("")||'<p class="muted">No requests.</p>');}
async function messages(){var f=await api("friends/list"),g=await api("chat/groups/list");app.innerHTML='<section class="card"><h2>MESSAGES</h2><h3>DIRECT</h3>'+((f.friends||[]).map(function(x){return btn("CHAT · "+esc(x),"chat:"+x);}).join("")||'<p class="muted">Add friends to start a chat.</p>')+'<h3>GROUP CHATS</h3>'+((g.groups||[]).map(function(x){return btn(esc(x.name)+" · "+x.memberCount+" MEMBERS","group:"+x.id);}).join("")||'<p class="muted">No group chats.</p>')+'<h3>CREATE GROUP</h3>'+field("groupName","Group name")+field("groupMembers","Friend usernames, comma separated")+btn("CREATE GROUP","group-create")+btn("BACK","home")+'</section>';}
async function openChat(peer,group){active={peer:peer,group:group};await renderChat();}
async function renderChat(){var p=active,path=p.group?"chat/groups/"+encodeURIComponent(p.group)+"/messages":"chat/direct/history?with="+encodeURIComponent(p.peer),r=await api(path),msgs=r.messages||[];app.innerHTML='<section class="card"><h2>'+esc(p.group?(r.group&&r.group.name||"Group chat"):p.peer)+'</h2><div class="chatbox" id="chatbox">'+msgs.map(function(m){return '<div class="msg '+(m.from===username?"mine":"")+'"><b>'+esc(m.from)+'</b><br>'+esc(m.text)+'</div>';}).join("")+'</div><textarea class="field" id="chatText" maxlength="2000" placeholder="Message"></textarea>'+btn("SEND","send-message","primary")+btn("BACK","messages")+'</section>';var box=document.getElementById("chatbox");box.scrollTop=box.scrollHeight;if(poll)clearInterval(poll);poll=setInterval(function(){if(active)renderChat().catch(function(){});},5000);}
async function sendMessage(){var p=active,t=v("chatText").trim();if(!t)return;await api(p.group?"chat/groups/"+encodeURIComponent(p.group)+"/send":"chat/direct/send","POST",p.group?{text:t}:{to:p.peer,text:t});await renderChat();}
async function groupCreate(){await api("chat/groups/create","POST",{name:v("groupName"),members:v("groupMembers").split(",").map(function(x){return x.trim();}).filter(Boolean)});messages();}
async function files(){app.innerHTML='<section class="card"><h2>PROJECT FILES</h2><p class="muted">Open a room to edit its live shared project in the Axolotl Studio.</p>'+btn("AVAILABLE ROOMS","rooms")+btn("RETURN TO EDITOR","editor")+btn("BACK","home")+'</section>';}
async function settings(){app.innerHTML='<section class="card"><h2>ACCOUNT SETTINGS</h2>'+btn("SET UP AUTHENTICATOR 2FA","2fa")+btn("REMOTE MENU CONFIGURATION","remote-config")+btn("DELETE ACCOUNT","delete-account","danger")+btn("SIGN OUT","logout","danger")+btn("BACK","home")+'</section>';}
function deleteAccountPage(){app.innerHTML='<section class="card"><h2>DELETE ACCOUNT</h2><p class="muted">This permanently removes your account, friends, direct messages, room memberships and rooms you own. This cannot be undone.</p>'+field("deletePassword","Current account password","password")+field("deletePhrase","Type DELETE MY ACCOUNT")+btn("VERIFY & DELETE ACCOUNT","delete-account-confirm","danger")+btn("CANCEL","settings")+'</section>';}
async function twofa(){var r=await api("security/2fa/setup","POST",{});app.innerHTML='<section class="card"><h2>AUTHENTICATOR SETUP</h2><p class="muted">Add this secret to a time-based authenticator.</p>'+note(r.secret)+field("twofaCode","6-digit code")+btn("VERIFY & ENABLE","2fa-verify","primary")+btn("CANCEL","settings")+'</section>';}
async function remoteConfig(){var r=await api("connect/config");app.innerHTML='<section class="card"><h2>REMOTE MENU CONFIGURATION</h2><p class="muted">Only built-in actions are accepted. Downloaded code is not executed.</p><textarea class="field" id="remoteJson" rows="14"></textarea>'+btn("PUBLISH","remote-save","primary")+btn("BACK","settings")+'</section>';document.getElementById("remoteJson").value=JSON.stringify(r,null,2);}
async function adminPanel(){var u=await api("admin/users"),r=await api("admin/rooms"),confirmUi=pendingDeleteRoom?note("Confirm permanent deletion of room "+pendingDeleteRoom+" and all its saved project data.")+btn("CONFIRM DELETE ROOM","confirm-delete-room","danger")+btn("CANCEL","cancel-delete-room"):"";app.innerHTML='<section class="card"><h2>ADMIN PANEL</h2>'+confirmUi+'<details class="admin-user-list"><summary class="tile">SHOW USER LIST · '+(u.users||[]).length+' ACCOUNTS</summary><div id="adminUsers"><p class="small">Edit all-time coding totals and successful room joins. Monthly history is kept separately.</p>'+((u.users||[]).map(function(x){var st=x.codingStats||{},rs=x.roomStats||{};return '<div class="tile"><b>'+esc(x.username)+'</b><span class="count">'+esc(x.role)+'</span><br><span class="small">'+(x.banned?"BANNED":"ACTIVE")+'</span><details><summary>EDIT STATISTICS</summary><label class="small">Coding time (hours)</label><input class="field" type="number" min="0" step="0.01" id="stat-hours-'+esc(x.username)+'" value="'+(Math.max(0,Number(st.totalSeconds)||0)/3600).toFixed(2)+'"><label class="small">Characters typed</label><input class="field" type="number" min="0" step="1" id="stat-chars-'+esc(x.username)+'" value="'+(Number(st.totalCharacters)||0)+'"><label class="small">Newlines</label><input class="field" type="number" min="0" step="1" id="stat-lines-'+esc(x.username)+'" value="'+(Number(st.totalLines)||0)+'"><label class="small">Successful room joins</label><input class="field" type="number" min="0" step="1" id="stat-joins-'+esc(x.username)+'" value="'+(Number(rs.totalJoins)||0)+'">'+btn("SAVE STATISTICS","save-stats:"+x.username,"primary")+'</details>'+(x.username.toLowerCase()!=="samuel"?btn(x.banned?"UNBAN":"BAN","ban:"+x.username+":"+(!x.banned)):"")+(x.username.toLowerCase()!==username.toLowerCase()?btn("DELETE ACCOUNT","delete-account:"+x.username,"danger"):"")+'</div>';}).join(""))+'</div></details><h3>ROOMS</h3>'+((r.rooms||[]).map(function(x){return '<div class="tile"><b>'+esc(x.name)+'</b> · '+esc(x.id)+'<br><span class="small">OWNER '+esc(x.owner)+'</span><input class="field" id="rename-room-'+esc(x.id)+'" maxlength="16" value="'+esc(x.name)+'" placeholder="New room name"><p class="small">Maximum 16 characters.</p>'+btn("RENAME ROOM","rename-room:"+x.id,"primary")+btn("DELETE ROOM","delete-room:"+x.id,"danger")+'</div>';}).join(""))+btn("BACK","home")+'</section>';}
async function action(a){if(a!=="rooms"&&roomPoll){clearInterval(roomPoll);roomPoll=null;}if(a.indexOf("rename-room:")===0){var renameId=a.slice(12),renameInput=document.getElementById("rename-room-"+renameId),newRoomName=renameInput?renameInput.value.trim():"";if(!newRoomName)throw Error("Enter a room name.");if(newRoomName.length>16)throw Error("Room names must be 16 characters or fewer.");await api("admin/room/rename","POST",{id:renameId,name:newRoomName});return adminPanel();}if(a.indexOf("delete-room:")===0){pendingDeleteRoom=a.slice(12);return adminPanel();}if(a==="cancel-delete-room"){pendingDeleteRoom="";return adminPanel();}if(a==="confirm-delete-room"){var roomId=pendingDeleteRoom;if(!roomId)throw Error("No room is selected for deletion.");var deletion=await api("admin/room/delete","POST",{id:roomId});if(!deletion.deleted)throw Error("The server did not confirm room deletion.");pendingDeleteRoom="";return adminPanel();}if(a.indexOf("chat:")===0)return openChat(a.slice(5),"");if(a.indexOf("group:")===0)return openChat("",a.slice(6));if(a.indexOf("accept:")===0){await api("friends/accept","POST",{username:a.slice(7)});return friends();}if(a.indexOf("unfriend:")===0){var friend=a.slice(9);if(!window.confirm("Unfriend "+friend+"? This removes the friendship for both accounts but keeps existing messages."))return friends();var removed=await api("friends/remove","POST",{username:friend});if(removed.status!=="removed")throw Error("The server did not confirm the friendship removal.");var check=await api("friends/list");if((check.friends||[]).some(function(x){return String(x).toLowerCase()===friend.toLowerCase();}))throw Error("The friendship is still active. Refresh and try again.");return friends();}if(a.indexOf("save-stats:")===0){var target=a.slice(11),hours=Number(v("stat-hours-"+target)),characters=Number(v("stat-chars-"+target)),lines=Number(v("stat-lines-"+target)),joins=Number(v("stat-joins-"+target));if(![hours,characters,lines,joins].every(function(n){return Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;}))throw Error("Enter valid non-negative statistics.");await api("admin/stats/update","POST",{username:target,hours:hours,characters:characters,lines:lines,roomJoins:joins});return adminPanel();}if(a.indexOf("delete-account:")===0){var target=a.slice(15);if(!window.confirm("Permanently delete account "+target+"? This cannot be undone and removes its rooms, friendships, direct messages and account access."))return adminPanel();var typed=window.prompt("Type "+target+" to confirm permanent deletion.");if(typed!==target)return adminPanel();var result=await api("admin/account/delete","POST",{username:target});if(!result.deleted)throw Error("The server did not confirm account deletion.");return adminPanel();}if(a.indexOf("ban:")===0){var q=a.split(":");await api(q[2]==="true"?"admin/ban":"admin/unban","POST",{username:q[1]});return adminPanel();}switch(a){case"home":return home();case"rooms":return rooms();case"create":return create();case"create-submit":return createSubmit();case"join":return join();case"join-submit":return joinSubmit();case"profile":return profile();case"profile-save":return profileSave();case"leaderboard":return leaderboard();case"friends":return friends();case"friend-add":await api("friends/request","POST",{username:v("friendName")});return friends();case"messages":return messages();case"group-create":return groupCreate();case"send-message":return sendMessage();case"files":return files();case"editor":if(nativeBridge)nativeBridge.closeToEditor();return;case"leave-room":if(!nativeBridge||typeof nativeBridge.leaveRoom!=="function")throw Error("Room controls are available from Axolotl Studio.");nativeBridge.leaveRoom();return home();case"settings":return settings();case"delete-account":return deleteAccountPage();case"delete-account-confirm":{var deletePassword=v("deletePassword"),deletePhrase=v("deletePhrase");if(deletePhrase!=="DELETE MY ACCOUNT")throw Error("Type DELETE MY ACCOUNT exactly to confirm.");var deleteChallenge=await api("account/delete/prepare","POST",{password:deletePassword});var deleteResult=await api("account/delete/confirm","POST",{challenge:deleteChallenge.challenge,confirmation:deletePhrase});if(!deleteResult.deleted)throw Error("The server did not confirm account deletion.");if(poll)clearInterval(poll);if(roomPoll)clearInterval(roomPoll);if(leaderboardPoll)clearInterval(leaderboardPoll);token="";username="";admin=false;if(nativeBridge)nativeBridge.logout();return login("Your Axolotl Connect account has been permanently deleted.");}case"2fa":return twofa();case"2fa-login":if(!pendingAuth)throw Error("Please sign in again.");pendingAuth.totp=v("totp").trim();var loginResult=await api("auth/login","POST",pendingAuth);if(loginResult.twoFactorRequired)throw Error("The authenticator code was not accepted.");var pendingName=pendingAuth.username;pendingAuth=null;return finishAuth(loginResult,pendingName);case"2fa-verify":await api("security/2fa/verify","POST",{code:v("twofaCode")});return settings();case"remote-config":return remoteConfig();case"remote-save":await api("admin/connect-config","POST",{config:JSON.parse(v("remoteJson"))});return home();case"admin":return adminPanel();case"logout":if(poll)clearInterval(poll);active=null;pendingAuth=null;try{await api("auth/logout","POST",{});}catch(e){}token="";username="";admin=false;if(nativeBridge)nativeBridge.logout();return login();}}
document.addEventListener("click",function(e){var target=e.target;if(target&&target.nodeType!==1)target=target.parentElement;if(!target)return;var a=target.closest("[data-action]");if(a){e.preventDefault();if(a.dataset.busy==="1")return;a.dataset.busy="1";a.disabled=true;Promise.resolve().then(function(){return action(a.dataset.action);}).catch(function(x){app.insertAdjacentHTML("afterbegin",note(x&&x.message?x.message:"The action failed. Please try again.",true));}).finally(function(){if(a.isConnected){a.dataset.busy="0";a.disabled=false;}});return;}var n=target.closest("[data-nav]");if(n){e.preventDefault();var map={HOME:"home",ROOMS:"rooms",CREATE:"create",JOIN:"join",PROFILE:"profile",LEADERBOARD:"leaderboard",FRIENDS:"friends",MESSAGES:"messages",FILES:"files",SETTINGS:"settings",ADMIN:"admin"};action(map[n.dataset.nav]).catch(function(x){app.insertAdjacentHTML("afterbegin",note(x.message,true));});return;}var room=target.closest("[data-room]");if(room){e.preventDefault();if(roomPoll){clearInterval(roomPoll);roomPoll=null;}join();document.getElementById("roomId").value=room.dataset.room;}});
document.addEventListener("submit",function(e){if(e.target.id==="loginForm"){e.preventDefault();auth(false).catch(function(x){login(x.message);});}});
document.addEventListener("click",function(e){if(e.target.id==="register")auth(true).catch(function(x){login(x.message);});});
if(nativeBridge){token=nativeBridge.getToken()||"";username=nativeBridge.getUsername()||"";}
if(token)api("auth/identity").then(function(x){username=x.username||username;admin=!!x.admin;navBuild();home();}).catch(function(){login("Session expired. Please sign in again.");});else login();
})();
</script></body></html>`;
const ROOM_PANEL_HTML="<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:transparent;color:#fff;font:600 13px system-ui, sans-serif}#wrap{width:100%;padding:0 8px}#toggle{width:44px;height:44px;border:1px solid #73549a;border-radius:50%;background:#241936;color:#e8dcff;display:flex;align-items:center;justify-content:center;cursor:pointer;outline:none}#toggle:active{background:#3a2854}#toggle svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#list{margin-top:7px;max-width:260px;padding:10px 12px;border:1px solid #60477e;border-radius:12px;background:#1c142b;box-shadow:0 5px 18px #0005}#title{font-weight:800;margin-bottom:7px;color:#d9c4ff}#names{line-height:1.7;overflow-wrap:anywhere}.empty{color:#bcaecb;font-weight:500}</style></head><body><div id=\"wrap\"><button id=\"toggle\" type=\"button\" aria-label=\"Show room members\" aria-expanded=\"false\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"3.5\"></circle><path d=\"M5 20c.7-3.5 3.2-5.3 7-5.3s6.3 1.8 7 5.3\"></path></svg></button><section id=\"list\" hidden><div id=\"title\">ONLINE MEMBERS · 0</div><div id=\"names\" class=\"empty\">No members online</div></section></div><script>(function(){var expanded=false,names=[];var button=document.getElementById(\"toggle\"),list=document.getElementById(\"list\"),title=document.getElementById(\"title\"),items=document.getElementById(\"names\");function draw(){button.setAttribute(\"aria-expanded\",expanded?\"true\":\"false\");button.setAttribute(\"aria-label\",expanded?\"Hide room members\":\"Show room members\");list.hidden=!expanded;title.textContent=\"ONLINE MEMBERS · \"+names.length;items.textContent=names.length?names.join(\"\\n\"):\"No members online\";items.className=names.length?\"\":\"empty\";if(window.AxoRoom&&AxoRoom.setExpanded)AxoRoom.setExpanded(expanded,names.length);}button.addEventListener(\"click\",function(){expanded=!expanded;draw();});window.updateRoomPanel=function(list,characters){names=Array.isArray(list)?list:[];draw();};window.updateRoomPanel([],0);})();</script></body></html>";const DEFAULT_CONNECT_UI={schema:1,version:1,refreshSeconds:30,announcement:"",menu:[{id:"profile",label:"MY PROFILE",enabled:true},{id:"admin",label:"🛡 ADMIN PANEL",enabled:true,adminOnly:true},{id:"friends",label:"FRIENDS · LIST & REQUESTS",enabled:true},{id:"messages",label:"MESSAGES · DIRECT & GROUP CHATS",enabled:true},{id:"create_room",label:"CREATE ROOM",enabled:true},{id:"rooms",label:"ROOMS · BROWSE AVAILABLE ROOMS",enabled:true},{id:"join_room",label:"JOIN ROOM BY ID",enabled:true},{id:"project_files",label:"PROJECT FILES",enabled:true},{id:"manage_account",label:"MANAGE ACCOUNT",enabled:true},{id:"leave_room",label:"LEAVE CURRENT ROOM",enabled:true},{id:"logout",label:"LOG OUT",enabled:true}]};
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
export default {async fetch(req,env){const u=new URL(req.url),p=u.pathname.split("/").filter(Boolean);if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});if(u.pathname==="/"||u.pathname==="/health")return json({service:"Axolotl Connect",status:"online",protocol:3});
const global=env.ROOMS.get(env.ROOMS.idFromName("__trg_connect_accounts_v2"));
if(req.method==="GET"&&u.pathname==="/room-panel")return new Response(ROOM_PANEL_HTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});if(req.method==="GET"&&(u.pathname==="/app"||u.pathname==="/app/"))return new Response(CONNECT_APP_HTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; frame-ancestors 'none'"}});
if(p[0]==="api"&&p[1]==="auth"&&req.method==="POST")return global.fetch(new Request("https://global/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="auth"&&p[2]==="identity"&&req.method==="GET")return global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});
if(p[0]==="api"&&p[1]==="friends")return global.fetch(new Request("https://global/friends/"+p.slice(2).join("/"),req));
 if(p[0]==="api"&&p[1]==="library")return global.fetch(new Request("https://global/library/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="chat")return global.fetch(new Request("https://global/chat/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="account"&&p[2]==="delete")return global.fetch(new Request("https://global/account/delete/"+(p[3]||"prepare"),req));
if(p[0]==="api"&&p[1]==="users")return global.fetch(new Request("https://global/users/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="profile")return global.fetch(new Request("https://global/profile/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="stats")return global.fetch(new Request("https://global/stats/"+p.slice(2).join("/")+u.search,req));
if(p[0]==="api"&&p[1]==="connect"&&p[2]==="config"&&req.method==="GET")return global.fetch("https://global/connect/config");
if(p[0]==="api"&&p[1]==="security")return global.fetch(new Request("https://global/security/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="admin")return global.fetch(new Request("https://global/admin/"+p.slice(2).join("/"),req));
if(p[0]==="api"&&p[1]==="rooms"&&p.length===2&&req.method==="POST"){const d=await body(req),user=await global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});if(!user.ok)return json({error:"Sign in required"},401);const identity=await user.json(),name=String(d.name||"Room").normalize("NFKC").trim(),visibility=["private","friends","public"].includes(d.visibility)?d.visibility:"private",password=visibility==="private"?String(d.password||""):"",id=roomCode(),ownerToken=rand(32),stub=env.ROOMS.get(env.ROOMS.idFromName(id));if(!name||name.length>16)return json({error:"Room names must contain 1–16 characters."},400);if(password&&(password.length<8||password.length>128))return json({error:"Private room passwords must contain 8–128 characters."},400);const passwordSalt=password?rand(16):"",passwordHash=password?await digest(password,passwordSalt):"";const init=await stub.fetch("https://room/init",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,name,visibility,owner:identity.username,ownerToken,passwordSalt,passwordHash})});if(!init.ok)return init;await global.fetch("https://global/rooms/add",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({id,name,visibility,owner:identity.username,ownerToken})});return json({roomId:id,name,visibility,ownerToken},201);}
if(p[0]==="api"&&p[1]==="invitations"&&req.method==="GET")return global.fetch("https://global/invitations/list",{headers:{Authorization:"Bearer "+auth(req)}});
if(p[0]==="api"&&p[1]==="invitations"&&p[2]&&req.method==="POST")return global.fetch(new Request("https://global/invitations/"+p[2],req));
if(p[0]==="api"&&p[1]==="rooms"&&p[2]==="list"&&req.method==="GET"){const response=await global.fetch("https://global/rooms/list",{headers:{Authorization:"Bearer "+auth(req)}});if(!response.ok)return response;const data=await response.json(),rooms=await Promise.all((data.rooms||[]).map(async room=>{try{const stub=env.ROOMS.get(env.ROOMS.idFromName(String(room.id||"").toUpperCase()));const online=await stub.fetch("https://room/online");const presence=await online.json();return {...room,participantCount:Number(presence.count)||0};}catch{return {...room,participantCount:0};}}));return json({rooms});}
if(p[0]==="api"&&p[1]==="rooms"&&p.length>=3){const id=p[2].toUpperCase(),stub=env.ROOMS.get(env.ROOMS.idFromName(id));if(p[3]==="online"&&req.method==="GET")return stub.fetch("https://room/online");if(p[3]==="join"&&req.method==="POST"){const d=await body(req),g=await global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});if(!g.ok)return json({error:"Sign in required"},401);const user=await g.json();const joined=await stub.fetch("https://room/join",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:user.username,token:auth(req),password:d.password||""})});if(!joined.ok)return joined;const joinData=await joined.clone().json();await global.fetch("https://global/rooms/member/add",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({roomId:id,username:user.username,participantToken:joinData.participantToken})});await global.fetch("https://global/stats/record-room-join",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({roomId:id})});return joined;}
if(p[3]==="invite"&&req.method==="POST"){const d=await body(req),g=await global.fetch("https://global/identity",{headers:{Authorization:"Bearer "+auth(req)}});if(!g.ok)return json({error:"Sign in required"},401);const user=await g.json(),target=String(d.username||"").trim();const invited=await stub.fetch("https://room/invite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({owner:user.username,target})});if(!invited.ok)return invited;const info=await stub.fetch("https://room/info"),room=await info.json();return global.fetch("https://global/invitations/add",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth(req)},body:JSON.stringify({roomId:id,owner:user.username,target,name:room.name||"Axolotl room"})});}
if(p[3]==="admin"&&p[4]==="rename"&&req.method==="POST")return stub.fetch(new Request("https://room/admin/rename",req));if(p[3]==="ws"&&req.headers.get("Upgrade")==="websocket")return stub.fetch(new Request("https://room/ws"+u.search,req));
if(p[3]==="data")return stub.fetch(new Request("https://room/data",req));
if(p[3]==="delete"&&req.method==="POST"){const deleted=await stub.fetch(new Request("https://room/delete",req));if(!deleted.ok)return deleted;const cleanup=await global.fetch("https://global/rooms/remove",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,ownerToken:auth(req)})});if(!cleanup.ok)return json({error:"Room data was deleted, but its directory cleanup failed. Refresh the room list or contact an administrator."},502);const cleanupResult=await cleanup.json();if(!cleanupResult.removed)return json({error:"Room data was deleted, but the registry did not confirm removal."},502);return json({deleted:true,id,registryRemoved:true});}}
return json({error:"Not found"},404);}};
export class TrgConnectRoom{
 constructor(ctx,env){this.ctx=ctx;this.env=env;}
 async fetch(req){const u=new URL(req.url),path=u.pathname.slice(1),d=await body(req);
 const accountUsers=await this.ctx.storage.get("users")||{};let nextAccountId=Math.max(1,Number(await this.ctx.storage.get("nextAccountId"))||1),idsChanged=false;
 const assignedIds=new Set(Object.values(accountUsers).map(x=>x?.accountId).filter(Boolean));
 // Migrate public IDs without changing their numeric identity. Preserve the old
 // value internally for reconciliation with any records that still reference it.
 for(const user of Object.values(accountUsers)){const m=/^(?:TRG|AXO)-(\d+)$/.exec(String(user?.accountId||""));if(!m)continue;nextAccountId=Math.max(nextAccountId,Number(m[1])+1);if(String(user.accountId).startsWith("TRG-")){user.legacyAccountId=user.legacyAccountId||user.accountId;user.accountId="AXO-"+String(Number(m[1])).padStart(6,"0");idsChanged=true;}}
 const missingIds=Object.entries(accountUsers).filter(([,x])=>x&&!x.accountId).sort((a,b)=>(a[1].createdAt||0)-(b[1].createdAt||0)||a[0].localeCompare(b[0]));
 for(const [,user] of missingIds){let id;do{id="AXO-"+String(nextAccountId++).padStart(6,"0");}while(assignedIds.has(id));user.accountId=id;assignedIds.add(id);idsChanged=true;}
 if(idsChanged){await this.ctx.storage.put("users",accountUsers);await this.ctx.storage.put("nextAccountId",nextAccountId);}else if(Number(await this.ctx.storage.get("nextAccountId"))!==nextAccountId)await this.ctx.storage.put("nextAccountId",nextAccountId);
 if(path==="register"&&req.method==="POST"){const username=String(d.username||"").normalize("NFKC").trim(),password=String(d.password||"");if(!/^[A-Za-z0-9_]{3,20}$/.test(username)||password.length<10||password.length>128)return json({error:"Username must be 3–20 letters, numbers or underscores; password must be at least 10 characters."},400);const users=await this.ctx.storage.get("users")||{};const key=username.toLowerCase();if(Object.keys(users).some(existing=>existing.normalize("NFKC").toLowerCase()===key)||users[key])return json({error:"That username is already taken. Usernames are case-insensitive."},409);const salt=rand(16),hash=await digest(password,salt),accountId="AXO-"+String(nextAccountId).padStart(6,"0");users[key]={username,accountId,salt,hash,createdAt:Date.now(),blocked:[],allowed:[]};await this.ctx.storage.put("users",users);await this.ctx.storage.put("nextAccountId",nextAccountId+1);return json({username,accountId},201);}
 if(path==="login"&&req.method==="POST"){const users=await this.ctx.storage.get("users")||{},u=users[String(d.username||"").toLowerCase()];if(!u||await digest(String(d.password||""),u.salt)!==u.hash)return json({error:"Invalid username or password"},401);if(accountBanned(u))return json({error:"This account is banned or temporarily suspended. Contact Axolotl Connect support."},403);if(u.twoFactor?.enabled&&!await verifyTotp(u.twoFactor.secret,d.totp))return json({twoFactorRequired:true,error:"Enter the six-digit code from your authenticator app."});const sessions=await this.ctx.storage.get("sessions")||{},token=rand(32);sessions[token]={username:u.username,createdAt:Date.now()};await this.ctx.storage.put("sessions",sessions);return json({username:u.username,accountId:u.accountId||"",token,admin:u.role==="admin"});}
 const sessions=await this.ctx.storage.get("sessions")||{},token=auth(req),session=sessions[token],username=session?.username;
 const currentUsers=await this.ctx.storage.get("users")||{},currentUser=username?currentUsers[username.toLowerCase()]:null;
 if(username&&(!currentUser||accountBanned(currentUser))){delete sessions[token];await this.ctx.storage.put("sessions",sessions);return json({error:"This account is unavailable or banned."},403);}
 if(path==="logout"&&req.method==="POST"){if(!session)return json({error:"Sign in required"},401);delete sessions[token];await this.ctx.storage.put("sessions",sessions);return json({loggedOut:true});}
 if(path==="rooms/canjoin"&&req.method==="POST"){const owner=String(d.owner||"").toLowerCase(),visitor=String(d.username||"").toLowerCase(),users=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{},o=users[owner],v=users[visitor];if(!o||!v)return json({allowed:false});if((o.blocked||[]).includes(visitor))return json({allowed:false,reason:"blocked"});if(owner!==visitor&&(o.allowed||[]).length&&!(o.allowed||[]).includes(visitor)&&!d.passwordAuthorized&&!d.roomInvited)return json({allowed:false,reason:"not_whitelisted"});if(d.visibility==="friends"&&owner!==visitor&&!(friends[owner]||[]).includes(visitor))return json({allowed:false,reason:"friends_only"});return json({allowed:true});}
 if(path==="rooms/member/add"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const key=username.toLowerCase(),members=await this.ctx.storage.get("roomMemberships")||{},list=(members[key]||[]).filter(x=>x.id!==d.roomId);list.push({id:d.roomId,participantToken:d.participantToken});members[key]=list;await this.ctx.storage.put("roomMemberships",members);return json({ok:true});}
 if(path==="rooms/add"&&req.method==="POST"){if(!username)return json({error:"Sign in required"},401);const rooms=await this.ctx.storage.get("ownedRooms")||{};rooms[username.toLowerCase()]=[...(rooms[username.toLowerCase()]||[]),{id:d.id,name:d.name,visibility:d.visibility,ownerToken:d.ownerToken}];await this.ctx.storage.put("ownedRooms",rooms);const all=await this.ctx.storage.get("allRooms")||{};all[d.id]={id:d.id,name:d.name,visibility:d.visibility,owner:d.owner,createdAt:Date.now()};await this.ctx.storage.put("allRooms",all);return json({ok:true});}
 if(path==="rooms/remove"&&req.method==="POST"){const id=String(d.id||"").trim().toUpperCase(),ownerToken=String(d.ownerToken||"");if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id)||!ownerToken)return json({error:"Room ID and owner credential are required."},400);const rooms=await this.ctx.storage.get("ownedRooms")||{};let removed=false;for(const key of Object.keys(rooms)){const before=rooms[key]||[];rooms[key]=before.filter(room=>!(String(room.id||"").toUpperCase()===id&&room.ownerToken===ownerToken));if(rooms[key].length!==before.length)removed=true;}if(!removed)return json({removed:false,error:"Room owner credential did not match the registry."},403);await this.ctx.storage.put("ownedRooms",rooms);const all=await this.ctx.storage.get("allRooms")||{};delete all[id];await this.ctx.storage.put("allRooms",all);const memberships=await this.ctx.storage.get("roomMemberships")||{};for(const key of Object.keys(memberships))memberships[key]=(memberships[key]||[]).filter(item=>String(item.id||"").toUpperCase()!==id);await this.ctx.storage.put("roomMemberships",memberships);const invites=await this.ctx.storage.get("invitations")||{};for(const key of Object.keys(invites))invites[key]=(invites[key]||[]).filter(item=>String(item.roomId||"").toUpperCase()!==id);await this.ctx.storage.put("invitations",invites);return json({removed:true,id});}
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
  return json({users:Object.values(users).map(x=>({username:x.username,accountId:x.accountId||"",createdAt:x.createdAt,banned:accountBanned(x),bannedUntil:Number(x.bannedUntil)||0,role:x.role==="admin"?"admin":"user",displayName:x.displayName||x.username,bio:x.bio||"",codingStats:{totalSeconds:Number(x.codingStats?.totalSeconds)||0,totalCharacters:Number(x.codingStats?.totalCharacters)||0,totalLines:Number(x.codingStats?.totalLines)||0},roomStats:{totalJoins:Number(x.roomStats?.totalJoins)||0}})).sort((a,b)=>a.createdAt-b.createdAt)});
 }
 if(path==="admin/stats/update"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const target=String(d.username||"").trim().toLowerCase(),users=await this.ctx.storage.get("users")||{},victim=users[target];
  if(!victim)return json({error:"Account not found."},404);
  const values=[Number(d.hours),Number(d.characters),Number(d.lines),Number(d.roomJoins)];
  if(!values.every(n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER))return json({error:"Statistics must be finite non-negative numbers."},400);
  const [hours,characters,lines,roomJoins]=values;
  if(!Number.isSafeInteger(Math.floor(hours*3600))||!Number.isSafeInteger(Math.floor(characters))||!Number.isSafeInteger(Math.floor(lines))||!Number.isSafeInteger(Math.floor(roomJoins)))return json({error:"Statistics are outside the supported range."},400);
  const stats=victim.codingStats||(victim.codingStats={});
  stats.totalSeconds=Math.floor(hours*3600);stats.totalCharacters=Math.floor(characters);stats.totalLines=Math.floor(lines);
  victim.roomStats=victim.roomStats||{};victim.roomStats.totalJoins=Math.floor(roomJoins);
  await this.ctx.storage.put("users",users);
  return json({updated:true,username:victim.username,allTime:{seconds:stats.totalSeconds,characters:stats.totalCharacters,lines:stats.totalLines},roomJoins:victim.roomStats.totalJoins});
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
  const id=String(d.id||"").trim().toUpperCase(),name=String(d.name||"").normalize("NFKC").trim();
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id)||!name||name.length>16)return json({error:"A valid room ID and a name of 1–16 characters are required."},400);
  const all=await this.ctx.storage.get("allRooms")||{},room=all[id];if(!room)return json({error:"Room not found."},404);
  const ownedForRename=await this.ctx.storage.get("ownedRooms")||{};let ownerToken="";for(const items of Object.values(ownedForRename))for(const item of items||[])if(item.id===id)ownerToken=item.ownerToken||"";if(!ownerToken)return json({error:"Room owner credentials are unavailable for this rename."},409);const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(id)),changed=await stub.fetch("https://room/admin/rename",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+ownerToken},body:JSON.stringify({name})});
  if(!changed.ok)return changed;
  room.name=name;all[id]=room;await this.ctx.storage.put("allRooms",all);
  const owned=await this.ctx.storage.get("ownedRooms")||{};for(const key of Object.keys(owned))for(const item of owned[key]||[])if(item.id===id)item.name=name;await this.ctx.storage.put("ownedRooms",owned);
  const invites=await this.ctx.storage.get("invitations")||{};for(const key of Object.keys(invites))for(const invite of invites[key]||[])if(invite.roomId===id)invite.name=name;await this.ctx.storage.put("invitations",invites);
  return json({renamed:true,id,name});
 }
 if(path==="admin/room/delete"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const id=String(d.id||"").trim().toUpperCase();
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id))return json({error:"Invalid room ID."},400);
  const all=await this.ctx.storage.get("allRooms")||{},owned=await this.ctx.storage.get("ownedRooms")||{};
  // Use the administrator authorization marker and, when this is the
  // administrator's own room, its owner credential as a compatibility
  // fallback for rooms created by older Worker versions.
  let ownerToken="";
  for(const items of Object.values(owned))for(const item of items||[])
   if(String(item.id||"").toUpperCase()===id)ownerToken=String(item.ownerToken||"");
  const headers={"X-Axolotl-Admin-Verified":"1"};
  if(ownerToken)headers.Authorization="Bearer "+ownerToken;
  const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(id));
  // Prefer the room's native owner-delete route for rooms whose owner token
  // is present in the registry. Fall back to the administrator route for
  // older rooms, revoked owners, or legacy credentials.
  let deleted=null,ownerDeleteStatus=null,adminDeleteStatus=null;
  if(ownerToken){
   const ownerResult=await stub.fetch("https://room/delete",{method:"POST",headers:{Authorization:"Bearer "+ownerToken}});
   ownerDeleteStatus=ownerResult.status;
   if(ownerResult.ok||ownerResult.status===404)deleted=ownerResult;
  }
  if(!deleted){
   const adminResult=await stub.fetch("https://room/admin/delete",{method:"POST",headers:{"X-Axolotl-Admin-Verified":"1"}});
   adminDeleteStatus=adminResult.status;
   deleted=adminResult;
  }
  if(!deleted.ok&&deleted.status!==404){
   let failure={};try{failure=await deleted.clone().json();}catch{}
   return json({error:failure.error||"The room server refused deletion.",roomId:id,status:deleted.status,ownerCredentialFound:!!ownerToken,ownerDeleteStatus,adminDeleteStatus},deleted.status);
  }
  delete all[id];
  await this.ctx.storage.put("allRooms",all);
  for(const key of Object.keys(owned))owned[key]=(owned[key]||[]).filter(x=>String(x.id||"").toUpperCase()!==id);
  await this.ctx.storage.put("ownedRooms",owned);
  const memberships=await this.ctx.storage.get("roomMemberships")||{};
  for(const key of Object.keys(memberships))memberships[key]=(memberships[key]||[]).filter(x=>String(x.id||"").toUpperCase()!==id);
  await this.ctx.storage.put("roomMemberships",memberships);
  const invites=await this.ctx.storage.get("invitations")||{};
  for(const key of Object.keys(invites))invites[key]=(invites[key]||[]).filter(x=>String(x.roomId||"").toUpperCase()!==id);
  await this.ctx.storage.put("invitations",invites);
  return json({deleted:true,id,registryCleaned:true,projectWasAlreadyMissing:deleted.status===404});
 }
 if((path==="admin/delete-account"||path==="admin/account/delete")&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const target=String(d.username||"").trim().toLowerCase(),adminKey=username.toLowerCase(),users=await this.ctx.storage.get("users")||{},victim=users[target];
  if(!target||!victim)return json({error:"Account not found."},404);
  if(target===adminKey)return json({error:"You cannot delete the account you are currently using from the admin panel. Use Manage Account and verify its password instead."},403);
  if(victim.role==="admin"||target==="samuel")return json({error:"Administrator accounts are protected from deletion."},403);
  const friends=await this.ctx.storage.get("friends")||{},requests=await this.ctx.storage.get("friendRequests")||{},sessionsNow=await this.ctx.storage.get("sessions")||{},invitations=await this.ctx.storage.get("invitations")||{},owned=await this.ctx.storage.get("ownedRooms")||{},allRooms=await this.ctx.storage.get("allRooms")||{},roomMemberships=await this.ctx.storage.get("roomMemberships")||{},direct=await this.ctx.storage.get("directMessages")||{},groups=await this.ctx.storage.get("chatGroups")||{},groupMessages=await this.ctx.storage.get("groupMessages")||{},challenges=await this.ctx.storage.get("deleteChallenges")||{},library=await this.ctx.storage.get("publicCodeLibrary")||{};
  for(const room of (roomMemberships[target]||[])){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/remove-member",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:victim.username,participantToken:room.participantToken})});}catch{}}
  delete roomMemberships[target];
  for(const room of (owned[target]||[])){try{const stub=this.env.ROOMS.get(this.env.ROOMS.idFromName(room.id));await stub.fetch("https://room/delete",{method:"POST",headers:{Authorization:"Bearer "+room.ownerToken}});}catch{}}
  delete owned[target];
  for(const id of Object.keys(allRooms))if((allRooms[id].owner||"").toLowerCase()===target)delete allRooms[id];
  for(const k of Object.keys(friends))friends[k]=(friends[k]||[]).filter(x=>x!==target);delete friends[target];
  for(const k of Object.keys(requests)){const item=requests[k];if(item&&((item.from||"").toLowerCase()===target||(item.to||"").toLowerCase()===target))delete requests[k];}
  for(const k of Object.keys(sessionsNow))if((sessionsNow[k]?.username||"").toLowerCase()===target)delete sessionsNow[k];
  for(const k of Object.keys(invitations))invitations[k]=(invitations[k]||[]).filter(x=>(x.owner||"").toLowerCase()!==target);delete invitations[target];
  for(const k of Object.keys(direct))if(k.split("|").includes(target))delete direct[k];
  for(const id of Object.keys(groups)){const group=groups[id];if(!group)continue;group.members=(group.members||[]).filter(x=>x!==target);group.admins=(group.admins||[]).filter(x=>x!==target);if(group.owner===target){group.owner=group.members[0]||"";if(group.owner)group.admins=[...new Set([...group.admins,group.owner])];}if(!group.members.length){delete groups[id];delete groupMessages[id];}}
  for(const id of Object.keys(groupMessages))groupMessages[id]=(groupMessages[id]||[]).filter(message=>(message.from||"").toLowerCase()!==target);
  for(const other of Object.values(users)){other.blocked=(other.blocked||[]).filter(x=>x!==target);other.allowed=(other.allowed||[]).filter(x=>x!==target);}
  for(const challengeToken of Object.keys(challenges))if((challenges[challengeToken]?.username||"").toLowerCase()===target)delete challenges[challengeToken];
  for(const item of Object.values(library))if(String(item.authorKey||"").toLowerCase()===target){item.author="Deleted account";delete item.authorKey;}
  delete users[target];
  await this.ctx.storage.put("users",users);await this.ctx.storage.put("friends",friends);await this.ctx.storage.put("friendRequests",requests);await this.ctx.storage.put("sessions",sessionsNow);await this.ctx.storage.put("invitations",invitations);await this.ctx.storage.put("ownedRooms",owned);await this.ctx.storage.put("allRooms",allRooms);await this.ctx.storage.put("roomMemberships",roomMemberships);await this.ctx.storage.put("directMessages",direct);await this.ctx.storage.put("chatGroups",groups);await this.ctx.storage.put("groupMessages",groupMessages);await this.ctx.storage.put("deleteChallenges",challenges);await this.ctx.storage.put("publicCodeLibrary",library);
  return json({deleted:true,username:victim.username});
 }
 if(path==="admin/rename-account"&&req.method==="POST"){
  if(!currentUser||currentUser.role!=="admin")return json({error:"Administrator access required."},403);
  const oldKey=String(d.username||"").trim().toLowerCase(),newUsername=String(d.newUsername||"").normalize("NFKC").trim(),newKey=newUsername.toLowerCase(),users=await this.ctx.storage.get("users")||{},victim=users[oldKey];
  if(!victim)return json({error:"Account not found."},404);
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
 if(path==="library/list"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required."},401);
  const items=await this.ctx.storage.get("publicCodeLibrary")||{},query=String(new URL(req.url).searchParams.get("q")||"").trim().toLowerCase();
  const entries=Object.values(items).filter(item=>!item.deleted&&( !query||[item.title,item.description,item.language,item.author].some(value=>String(value||"").toLowerCase().includes(query)))).sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0)).slice(0,100).map(({code,...item})=>({...item,codeLength:code.length}));
  return json({entries,total:entries.length});
 }
 if(path==="library/item"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required."},401);
  const id=String(new URL(req.url).searchParams.get("id")||""),items=await this.ctx.storage.get("publicCodeLibrary")||{},item=items[id];
  if(!item||item.deleted)return json({error:"Library item not found."},404);
  return json({item});
 }
 if(path==="library/upload"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const title=String(d.title||"").normalize("NFKC").trim(),description=String(d.description||"").trim(),language=String(d.language||"Text").trim(),code=String(d.code||"");
  if(!title||title.length>80)return json({error:"Title must contain 1–80 characters."},400);
  if(description.length>500)return json({error:"Description cannot exceed 500 characters."},400);
  if(!language||language.length>32)return json({error:"Language must contain 1–32 characters."},400);
  if(!code.trim()||code.length>50000)return json({error:"Code must contain 1–50,000 characters."},400);
  const users=await this.ctx.storage.get("users")||{},author=users[username.toLowerCase()]?.username||username;
  const items=await this.ctx.storage.get("publicCodeLibrary")||{},allEntries=Object.values(items).filter(item=>!item.deleted);
  if(allEntries.length>=2000)return json({error:"The public library has reached its current capacity."},429);
  if(allEntries.filter(item=>String(item.authorKey||"").toLowerCase()===username.toLowerCase()).length>=50)return json({error:"Each account can publish up to 50 active library entries."},429);
  const id=rand(12),createdAt=Date.now();
  items[id]={id,title,description,language,code,author,authorKey:username.toLowerCase(),createdAt,updatedAt:createdAt};
  await this.ctx.storage.put("publicCodeLibrary",items);
  return json({uploaded:true,item:{id,title,description,language,author,createdAt,codeLength:code.length}},201);
 }
 if(path==="library/delete"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const id=String(d.id||""),items=await this.ctx.storage.get("publicCodeLibrary")||{},item=items[id];
  if(!item||item.deleted)return json({error:"Library item not found."},404);
  if(String(item.authorKey||"").toLowerCase()!==username.toLowerCase()&&currentUser?.role!=="admin")return json({error:"Only the uploader or an administrator can remove this item."},403);
  delete items[id];await this.ctx.storage.put("publicCodeLibrary",items);
  return json({deleted:true,id});
 }
 if(path==="profile/me"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  const month=new Date().toISOString().slice(0,7),stats=user.codingStats||{},monthly=stats.months?.[month]||{seconds:0,characters:0,lines:0};
  return json({profile:{username:user.username,accountId:user.accountId||"",displayName:user.displayName||user.username,bio:user.bio||"",email:user.email||"",avatarUrl:user.avatarUrl||"",admin:user.role==="admin",twoFactorEnabled:!!user.twoFactor?.enabled,roomStats:{totalJoins:Number(user.roomStats?.totalJoins)||0,lastJoinedAt:Number(user.roomStats?.lastJoinedAt)||0},codingStats:{month,monthly,allTime:{seconds:Number(stats.totalSeconds)||0,characters:Number(stats.totalCharacters)||0,lines:Number(stats.totalLines)||0}}}});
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
  const characters=Math.max(0,Math.min(5000,Math.floor(Number(d.characters)||0)));
  const lines=Math.max(0,Math.min(10000,Math.floor(Number(d.lines)||0)));
  if(!seconds&&!characters&&!lines)return json({recorded:true});
  const now=new Date(),month=now.toISOString().slice(0,7);
  const stats=user.codingStats||(user.codingStats={});
  stats.totalSeconds=Math.max(0,Number(stats.totalSeconds)||0);
  stats.totalCharacters=Math.max(0,Number(stats.totalCharacters)||0);
  stats.totalLines=Math.max(0,Number(stats.totalLines)||0);
  if(!stats.months||typeof stats.months!=="object"||Array.isArray(stats.months))stats.months={};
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
 if(path==="stats/record-room-join"&&req.method==="POST"){
  if(!username)return json({error:"Sign in required."},401);
  const users=await this.ctx.storage.get("users")||{},user=users[username.toLowerCase()];
  if(!user||accountBanned(user))return json({error:"Account unavailable."},403);
  user.roomStats=user.roomStats||{totalJoins:0,lastJoinedAt:0};
  user.roomStats.totalJoins=(Number(user.roomStats.totalJoins)||0)+1;
  user.roomStats.lastJoinedAt=Date.now();
  await this.ctx.storage.put("users",users);
  return json({recorded:true,totalJoins:user.roomStats.totalJoins});
 }
 if(path==="stats/leaderboard"&&req.method==="GET"){
  if(!username)return json({error:"Sign in required."},401);
  const metric=String(new URL(req.url).searchParams.get("metric")||"seconds");
  const users=await this.ctx.storage.get("users")||{};
  const entries=Object.values(users).filter(user=>user&&!accountBanned(user)).map(user=>({username:user.username,displayName:user.displayName||user.username,value:leaderboardValue(user,metric)}));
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
  if(user?.role==="admin"&&Object.values(users).filter(x=>x?.role==="admin").length<=1)return json({error:"The last administrator account cannot be deleted. Promote another administrator first."},403);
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
  const key=username.toLowerCase(),users=await this.ctx.storage.get("users")||{},friends=await this.ctx.storage.get("friends")||{},requests=await this.ctx.storage.get("friendRequests")||{},sessionsNow=await this.ctx.storage.get("sessions")||{},invitations=await this.ctx.storage.get("invitations")||{},owned=await this.ctx.storage.get("ownedRooms")||{},allRooms=await this.ctx.storage.get("allRooms")||{},roomMemberships=await this.ctx.storage.get("roomMemberships")||{},direct=await this.ctx.storage.get("directMessages")||{},groups=await this.ctx.storage.get("chatGroups")||{},groupMessages=await this.ctx.storage.get("groupMessages")||{},library=await this.ctx.storage.get("publicCodeLibrary")||{};
  if(!users[key])return json({error:"Account no longer exists."},404);
  if(users[key].role==="admin"&&Object.values(users).filter(x=>x?.role==="admin").length<=1)return json({error:"The last administrator account cannot be deleted. Promote another administrator first."},403);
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
  for(const id of Object.keys(groups)){const group=groups[id];if(!group)continue;group.members=(group.members||[]).filter(x=>x!==key);group.admins=(group.admins||[]).filter(x=>x!==key);if(group.owner===key){group.owner=group.members[0]||"";if(group.owner)group.admins=[...new Set([...group.admins,group.owner])];}
   if(group.members.length===0){delete groups[id];delete groupMessages[id];}
  }
  for(const id of Object.keys(groupMessages))groupMessages[id]=(groupMessages[id]||[]).filter(message=>(message.from||"").toLowerCase()!==key);
  for(const other of Object.values(users)){other.blocked=(other.blocked||[]).filter(x=>x!==key);other.allowed=(other.allowed||[]).filter(x=>x!==key);}
  for(const item of Object.values(library))if(String(item.authorKey||"").toLowerCase()===key){item.author="Deleted account";delete item.authorKey;}
  delete users[key];delete challenges[token];
  await this.ctx.storage.put("users",users);await this.ctx.storage.put("friends",friends);await this.ctx.storage.put("friendRequests",requests);await this.ctx.storage.put("sessions",sessionsNow);await this.ctx.storage.put("invitations",invitations);await this.ctx.storage.put("ownedRooms",owned);await this.ctx.storage.put("allRooms",allRooms);await this.ctx.storage.put("roomMemberships",roomMemberships);await this.ctx.storage.put("directMessages",direct);await this.ctx.storage.put("chatGroups",groups);await this.ctx.storage.put("groupMessages",groupMessages);await this.ctx.storage.put("deleteChallenges",challenges);await this.ctx.storage.put("publicCodeLibrary",library);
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
 if(path==="friends/remove"&&req.method==="POST"){const friendKey=String(d.username||d.target||"").normalize("NFKC").trim().toLowerCase();if(!username)return json({error:"Sign in required"},401);if(!friendKey||friendKey===key||!users[friendKey])return json({error:"Friend account not found."},404);const friends=await this.ctx.storage.get("friends")||{};let wasFriend=false;for(const owner of Object.keys(friends)){if(owner.toLowerCase()===key||owner.toLowerCase()===friendKey){const before=Array.isArray(friends[owner])?friends[owner]:[];if(owner.toLowerCase()===key&&before.some(x=>String(x).toLowerCase()===friendKey))wasFriend=true;friends[owner]=before.filter(x=>String(x).toLowerCase()!==(owner.toLowerCase()===key?friendKey:key));}}if(!Object.prototype.hasOwnProperty.call(friends,key))friends[key]=[];if(!Object.prototype.hasOwnProperty.call(friends,friendKey))friends[friendKey]=[];await this.ctx.storage.put("friends",friends);const reqs=await this.ctx.storage.get("friendRequests")||{};for(const requestId of Object.keys(reqs)){const item=reqs[requestId];if(item&&[item.from,item.to].some(value=>String(value||"").trim().toLowerCase()===key)&&[item.from,item.to].some(value=>String(value||"").trim().toLowerCase()===friendKey))delete reqs[requestId];}delete reqs[key+":"+friendKey];delete reqs[friendKey+":"+key];await this.ctx.storage.put("friendRequests",reqs);return json({status:"removed",removed:wasFriend,username:users[friendKey].username});}
 if(path==="friends/list"){const friends=await this.ctx.storage.get("friends")||{},reqs=await this.ctx.storage.get("friendRequests")||{};return json({friends:(friends[key]||[]).map(k=>users[k]?.username).filter(Boolean),incoming:Object.values(reqs).filter(x=>x.to.toLowerCase()===key)});}
 if(path==="friends/block"||path==="friends/allow"){if(!target||!users[target])return json({error:"User not found"},404);const field=path.endsWith("block")?"blocked":"allowed";me[field]=[...new Set([...(me[field]||[]),target])];if(field==="blocked")me.allowed=(me.allowed||[]).filter(x=>x!==target);else me.blocked=(me.blocked||[]).filter(x=>x!==target);await this.ctx.storage.put("users",users);return json({status:field});}}
 // Room endpoints share this Durable Object class with the account registry.
 if(path==="init"&&req.method==="POST"){if(await this.ctx.storage.get("meta"))return json({error:"Room exists"},409);await this.ctx.storage.put("meta",{...d,createdAt:Date.now(),files:{},participants:{}});return json({ok:true});}
 const meta=await this.ctx.storage.get("meta");if(!meta)return json({error:"Room not found"},404);
 if(path==="admin/rename"&&req.method==="POST"){if(auth(req)!==meta.ownerToken)return json({error:"Only the room owner can rename this room."},403);const name=String(d.name||"").trim().slice(0,48);if(!name)return json({error:"Room name is required."},400);meta.name=name;await this.ctx.storage.put("meta",meta);return json({renamed:true,name});}
 if(path==="admin/rename-account"&&req.method==="POST"){const oldName=String(d.oldName||"").toLowerCase(),newName=String(d.newName||"").trim();if(String(meta.owner||"").toLowerCase()===oldName)meta.owner=newName;meta.pendingInvites=(meta.pendingInvites||[]).map(x=>String(x).toLowerCase()===oldName?newName.toLowerCase():x);meta.invited=(meta.invited||[]).map(x=>String(x).toLowerCase()===oldName?newName.toLowerCase():x);const peers=await this.ctx.storage.get("participants")||{};for(const peer of Object.values(peers))if(String(peer.username||"").toLowerCase()===oldName)peer.username=newName;await this.ctx.storage.put("participants",peers);await this.ctx.storage.put("meta",meta);for(const ws of this.ctx.getWebSockets()){const attachment=ws.deserializeAttachment()||{};if(String(attachment.username||"").toLowerCase()===oldName){attachment.username=newName;ws.serializeAttachment(attachment);}}this.broadcast({type:"presence",participants:this.participants()});return json({renamed:true});}
 if(path==="admin/delete"&&req.method==="POST"){const ownerAuthorized=auth(req)===meta.ownerToken,adminAuthorized=req.headers.get("X-Axolotl-Admin-Verified")==="1";if(!ownerAuthorized&&!adminAuthorized)return json({error:"Room administrator credential required."},403);for(const ws of this.ctx.getWebSockets())try{ws.close(4004,"Room deleted by administrator");}catch{}await this.ctx.storage.deleteAll();return json({deleted:true});}
 if(path==="info"&&req.method==="GET")return json({id:meta.id,name:meta.name,owner:meta.owner,visibility:meta.visibility});
 if(path==="online"&&req.method==="GET")return json({count:this.participants().length});
 if(path==="invite"&&req.method==="POST"){if(d.owner!==meta.owner)return json({error:"Only the original owner can invite users."},403);const target=String(d.target||"").trim();if(!/^[A-Za-z0-9_]{3,20}$/.test(target))return json({error:"Invalid username"},400);meta.pendingInvites=[...new Set([...(meta.pendingInvites||[]),target.toLowerCase()])];await this.ctx.storage.put("meta",meta);return json({pending:true});}
 if(path==="invite/accept"&&req.method==="POST"){const target=String(d.target||"").toLowerCase();if(!(meta.pendingInvites||[]).includes(target))return json({error:"Invitation not found"},404);meta.pendingInvites=meta.pendingInvites.filter(x=>x!==target);meta.invited=[...new Set([...(meta.invited||[]),target])];await this.ctx.storage.put("meta",meta);return json({accepted:true});}
 if(path==="join"&&req.method==="POST"){const username=String(d.username||"");if(!username)return json({error:"Login required"},401);const invited=meta.invited||[],isInvited=invited.includes(username.toLowerCase()),passwordProtected=typeof meta.passwordHash==="string"&&meta.passwordHash.length>0;if(meta.owner!==username&&meta.visibility==="private"&&!isInvited&&!passwordProtected)return json({error:"Private room: ask the owner for an invitation or room password."},403);if(meta.owner!==username&&passwordProtected&&!isInvited&&!equalHash(await digest(String(d.password||""),meta.passwordSalt||""),meta.passwordHash))return json({error:"Private room password is required or incorrect."},403);const accessStub=this.env.ROOMS.get(this.env.ROOMS.idFromName("__trg_connect_accounts_v2"));const check=await accessStub.fetch("https://global/rooms/canjoin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,owner:meta.owner,visibility:meta.visibility,passwordAuthorized:passwordProtected&&!isInvited,roomInvited:isInvited})});const allowed=await check.json();if(!allowed.allowed)return json({error:allowed.reason==="blocked"?"The room owner has blocked this account.":allowed.reason==="not_whitelisted"?"The room owner has not whitelisted this account.":allowed.reason==="friends_only"?"This room is for friends only.":"This is a private room; ask the owner for access."},403);const participants=await this.ctx.storage.get("participants")||{};const participantToken=rand(32),color=["#ff6b6b","#4dabf7","#51cf66","#ffd43b","#cc5de8","#20c997","#ff922b","#f06595"][Object.keys(participants).length%8];participants[participantToken]={username,color,joinedAt:Date.now()};await this.ctx.storage.put("participants",participants);return json({participantToken,roomId:meta.id,name:meta.name,project:await this.ctx.storage.get("project")||{}});}
 if(path==="ws"&&req.headers.get("Upgrade")==="websocket"){const t=auth(req),participants=await this.ctx.storage.get("participants")||{},peer=participants[t],now=Date.now();if(peer&&now-Number(peer.lastSeenAt||peer.joinedAt||0)>604800000)return new Response("Session expired",{status:401});if(!peer&&(t!==meta.ownerToken||(meta.ownerBanned&&(!meta.ownerBannedUntil||now<meta.ownerBannedUntil))))return new Response("Unauthorized",{status:401});if(peer){peer.lastSeenAt=now;await this.ctx.storage.put("participants",participants);}const pair=new WebSocketPair(),client=pair[0],server=pair[1];this.ctx.acceptWebSocket(server);server.serializeAttachment({...((peer)||{username:meta.owner,color:"#b197fc",owner:true}),participantToken:peer?t:"",connectedAt:now,lastSeenAt:now,editor:true});server.send(JSON.stringify({type:"connected",canEdit:true,sequence:Number(await this.ctx.storage.get("seq"))||0,participants:this.participants(),project:await this.ctx.storage.get("project")||{}}));await this.refreshPresence();await this.ctx.storage.setAlarm(Date.now()+20000);return new Response(null,{status:101,webSocket:client});}
 if(path==="data"&&req.method==="GET"){const access=auth(req),participants=await this.ctx.storage.get("participants")||{};if((access===meta.ownerToken&&meta.ownerBanned&&(!meta.ownerBannedUntil||Date.now()<meta.ownerBannedUntil))||(access!==meta.ownerToken&&!participants[access]))return json({error:"Room membership required"},401);return json({room:{id:meta.id,name:meta.name,visibility:meta.visibility,owner:meta.owner},project:await this.ctx.storage.get("project")||{}});}
 if(path==="remove-member"&&req.method==="POST"){const participants=await this.ctx.storage.get("participants")||{},entry=participants[d.participantToken];if(entry&&entry.username.toLowerCase()===String(d.username||"").toLowerCase()){delete participants[d.participantToken];await this.ctx.storage.put("participants",participants);await this.refreshPresence();}return json({removed:true});}
 if(path==="owner/set-ban"&&req.method==="POST"){if(auth(req)!==meta.ownerToken)return json({error:"Only the room owner can change this access state."},403);meta.ownerBanned=!!d.banned;meta.ownerBannedUntil=meta.ownerBanned?Number(d.until)||0:0;await this.ctx.storage.put("meta",meta);if(meta.ownerBanned)for(const ws of this.ctx.getWebSockets()){const attachment=ws.deserializeAttachment()||{};if(attachment.owner)try{ws.close(4003,"Account banned");}catch{}}return json({updated:true,banned:meta.ownerBanned,bannedUntil:meta.ownerBannedUntil||0});}
 if(path==="admin/delete"&&req.method==="POST"){const ownerAuthorized=!!meta.ownerToken&&auth(req)===meta.ownerToken;const adminAuthorized=req.headers.get("X-Axolotl-Admin-Verified")==="1";if(!ownerAuthorized&&!adminAuthorized)return json({error:"Administrator authorization required."},403);for(const ws of this.ctx.getWebSockets())try{ws.close(4001,"Room deleted by administrator");}catch{}await this.ctx.storage.deleteAll();return json({deleted:true});}
 if(path==="delete"&&req.method==="POST"){if(auth(req)!==meta.ownerToken||meta.ownerBanned)return json({error:"Only an active room owner can delete this room."},403);await this.ctx.storage.deleteAll();return json({deleted:true});}
 return json({error:"Not found"},404);
 }
 async webSocketMessage(ws,msg){
 const attachment=ws.deserializeAttachment()||{};let d;
 try{d=JSON.parse(typeof msg==="string"?msg:new TextDecoder().decode(msg));}catch{try{ws.send(JSON.stringify({type:"protocol_error",error:"Invalid JSON message"}));}catch{}return;}
 if(!d||typeof d.type!=="string")return;
 const now=Date.now();
 if(attachment.owner){const meta=await this.ctx.storage.get("meta");if(!meta||meta.ownerBanned&&(!meta.ownerBannedUntil||now<meta.ownerBannedUntil)){try{ws.close(4003,"Owner session revoked");}catch{}return;}}
 else {const participants=await this.ctx.storage.get("participants")||{},peer=participants[attachment.participantToken];if(!attachment.participantToken||!peer||String(peer.username||"").toLowerCase()!==String(attachment.username||"").toLowerCase()){try{ws.close(4003,"Room membership revoked");}catch{}return;}if(now-Number(peer.lastSeenAt||peer.joinedAt||0)>604800000){try{ws.close(4003,"Room session expired");}catch{}return;}}
 if(d.type==="heartbeat"){attachment.lastSeenAt=now;ws.serializeAttachment(attachment);if(!attachment.owner){const participants=await this.ctx.storage.get("participants")||{},peer=participants[attachment.participantToken];if(peer){peer.lastSeenAt=now;await this.ctx.storage.put("participants",participants);}}await this.refreshPresence();try{ws.send(JSON.stringify({type:"heartbeat_ack",serverTime:now,sequence:Number(await this.ctx.storage.get("seq"))||0}));}catch{}return;}
 if(JSON.stringify(d).length>65536){ws.close(1009,"Message exceeds 64 KiB");return;}
 const allowed=["edit","cursor","presence","file_create","file_delete","folder_create","snapshot","resync"];
 if(!allowed.includes(d.type))return;
 if(d.type==="resync"){try{ws.send(JSON.stringify({type:"connected",canEdit:true,sequence:Number(await this.ctx.storage.get("seq"))||0,participants:this.participants(),project:await this.ctx.storage.get("project")||{}}));}catch{}return;}
 const payload=d.payload&&typeof d.payload==="object"?d.payload:{};
 if(["edit","snapshot","file_create","file_delete","folder_create"].includes(d.type)){
  const path=String(payload.path||"");
  if(!path||path.length>240||path.startsWith("/")||path.includes("\\")||path.split("/").some(part=>!part||part==="."||part==="..")){
   try{ws.send(JSON.stringify({type:"protocol_error",error:"Invalid project path",payload:{path}}));}catch{}return;
  }
  if((d.type==="edit"||d.type==="snapshot"||d.type==="file_create")&&typeof payload.text!=="string"){
   try{ws.send(JSON.stringify({type:"protocol_error",error:"Document content must be text",payload:{path}}));}catch{}return;
  }
  const docs=await this.ctx.storage.get("project")||{};
  if(d.type==="edit"||d.type==="snapshot"){
   const current=docs[path]&&docs[path].type==="file"?docs[path]:{type:"file",content:"",revision:0};
   const revision=Math.max(0,Number(current.revision)||0);
   const hasRevision=Number.isSafeInteger(payload.baseRevision)&&payload.baseRevision>=0;
   const operationId=typeof payload.operationId==="string"?payload.operationId.slice(0,80):"";
   const opKey=operationId?String(attachment.username||"anonymous")+":"+operationId:"";
   const previousAcks=await this.ctx.storage.get("operationAcks")||{};
   if(opKey&&previousAcks[opKey]){
    try{ws.send(JSON.stringify({type:"ack",operationId,revision:previousAcks[opKey].revision,sequence:previousAcks[opKey].sequence,duplicate:true}));}catch{}return;
   }
   if(hasRevision&&payload.baseRevision!==revision){
    try{ws.send(JSON.stringify({type:"conflict",payload:{path,content:String(current.content||""),revision,baseRevision:payload.baseRevision,operationId}}));}catch{}return;
   }
   const nextRevision=revision+1;
   const seq=(Number(await this.ctx.storage.get("seq"))||0)+1;
   docs[path]={type:"file",content:payload.text,revision:nextRevision,updatedAt:Date.now()};
   await this.ctx.storage.put("project",docs);
   await this.ctx.storage.put("seq",seq);
   if(opKey){
    previousAcks[opKey]={revision:nextRevision,sequence:seq};
    const keys=Object.keys(previousAcks);
    for(let i=0;i<keys.length-512;i++)delete previousAcks[keys[i]];
    await this.ctx.storage.put("operationAcks",previousAcks);
   }
   const packet={type:"edit",sequence:seq,revision:nextRevision,sender:attachment.username,color:attachment.color||"#b197fc",payload:{path,text:payload.text,revision:nextRevision}};
   for(const peer of this.ctx.getWebSockets())if(peer!==ws)try{peer.send(JSON.stringify(packet));}catch{}
   try{ws.send(JSON.stringify({type:"ack",operationId,revision:nextRevision,sequence:seq}));}catch{}
   return;
  }
  const seq=(Number(await this.ctx.storage.get("seq"))||0)+1;
  if(d.type==="file_create")docs[path]={type:"file",content:payload.text,revision:0,updatedAt:Date.now()};
  else if(d.type==="folder_create")docs[path]={type:"folder",updatedAt:Date.now()};
  else if(d.type==="file_delete")delete docs[path];
  await this.ctx.storage.put("project",docs);
  await this.ctx.storage.put("seq",seq);
  const packet={type:d.type,sequence:seq,sender:attachment.username,color:attachment.color||"#b197fc",payload};
  for(const peer of this.ctx.getWebSockets())if(peer!==ws)try{peer.send(JSON.stringify(packet));}catch{}
  try{ws.send(JSON.stringify({type:"ack",operationId:payload.operationId||"",revision:0,sequence:seq}));}catch{}
  return;
 }
 const seq=(Number(await this.ctx.storage.get("seq"))||0)+1;
 await this.ctx.storage.put("seq",seq);
 const packet={type:d.type,sequence:seq,sender:attachment.username,color:attachment.color||"#b197fc",payload};
 for(const peer of this.ctx.getWebSockets())if(peer!==ws)try{peer.send(JSON.stringify(packet));}catch{}
 } async webSocketClose(ws){await this.refreshPresence();}
 async webSocketError(ws){try{ws.close();}catch{}}
 participants(){const byAccount=new Map(),now=Date.now();for(const socket of this.ctx.getWebSockets()){if(socket.readyState!==1)continue;const attachment=socket.deserializeAttachment();if(!attachment||!attachment.username)continue;const lastSeen=Number(attachment.lastSeenAt||attachment.connectedAt||0);if(lastSeen&&now-lastSeen>300000)continue;const key=String(attachment.username).trim().toLocaleLowerCase();if(!key)continue;const current=byAccount.get(key);if(!current||Number(attachment.connectedAt||0)<current.connectedAt)byAccount.set(key,{username:String(attachment.username).trim(),color:attachment.color||"#b197fc",connectedAt:Number(attachment.connectedAt||0)});}return Array.from(byAccount.values()).map(({username,color})=>({username,color}));}
 async refreshPresence(){const current=JSON.stringify(this.participants()),previous=await this.ctx.storage.get("presenceSnapshot")||"";if(current!==previous){await this.ctx.storage.put("presenceSnapshot",current);this.broadcast({type:"presence",participants:JSON.parse(current)});}}
 broadcast(v){for(const w of this.ctx.getWebSockets())try{w.send(JSON.stringify(v));}catch{}}
 async alarm(){const now=Date.now(),participants=await this.ctx.storage.get("participants")||{};for(const ws of this.ctx.getWebSockets()){if(ws.readyState!==1)continue;const a=ws.deserializeAttachment()||{};if(a.owner){const meta=await this.ctx.storage.get("meta");if(!meta||meta.ownerBanned&&(!meta.ownerBannedUntil||now<meta.ownerBannedUntil)){try{ws.close(4003,"Owner session revoked");}catch{}}continue;}const peer=participants[a.participantToken],lastSeen=Number(a.lastSeenAt||a.connectedAt||0);if(!peer||String(peer.username||"").toLowerCase()!==String(a.username||"").toLowerCase()||now-Number(peer.lastSeenAt||peer.joinedAt||0)>604800000){try{ws.close(4003,"Room membership expired or revoked");}catch{}continue;}if(!lastSeen||now-lastSeen>300000){try{ws.close(4008,"Heartbeat timeout");}catch{}}}await this.refreshPresence();if(this.ctx.getWebSockets().some(ws=>ws.readyState===1))await this.ctx.storage.setAlarm(now+20000);}
}