#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include "resource.h"
#include <winhttp.h>
#include <commctrl.h>
#include <commdlg.h>
#include <shellapi.h>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <utility>
#include <system_error>
#include <string>
#include <vector>
#include <thread>
#include <memory>
#include <mutex>
#include <atomic>
#include <algorithm>
#include <sstream>
#include <cstdio>
#include <cctype>
#include <cstdint>
#pragma comment(lib, "winhttp.lib")
#pragma comment(lib, "comctl32.lib")
namespace {
    // Legacy deployed hostname: keep it until a custom-domain migration can preserve existing rooms.
    constexpr wchar_t kHost[] = L"trg-connect-relay.trgconnectstudio.workers.dev";
    constexpr int ID_USER=101, ID_PASS=102, ID_TOTP=103, ID_REGISTER=104, ID_LOGIN=105;
    constexpr int ID_ROOM_NAME=110, ID_VISIBILITY=111, ID_CREATE=112, ID_REFRESH=113, ID_ROOMS=114, ID_JOIN=115, ID_ROOM_PASS=116, ID_ROOM_CODE=117, ID_RENAME=118, ID_SHARE=119;
    constexpr int ID_PATH=120, ID_OPEN=121, ID_SAVE=122, ID_EDITOR=123, ID_STATUS=124, ID_RESOLVE=125;
    constexpr UINT WM_REMOTE_TEXT=WM_APP+77;
    constexpr UINT WM_SEND_SNAPSHOT=WM_APP+78;
    HWND g_window=nullptr, g_user=nullptr, g_pass=nullptr, g_totp=nullptr, g_roomName=nullptr;
    HWND g_visibility=nullptr, g_rooms=nullptr, g_roomPass=nullptr, g_roomCode=nullptr, g_path=nullptr, g_editor=nullptr, g_status=nullptr;
    std::string g_token, g_roomId, g_roomToken;
    std::filesystem::path g_file;
    std::thread g_socketThread;
    std::atomic<bool> g_socketStop{
        false
    }
    ;
    std::mutex g_socketMutex;
    HINTERNET g_socket=nullptr;
    std::string g_lastSent;
    std::string g_inFlightText,g_inFlightOperationId;
    std::uint64_t g_revision=0,g_operationCounter=0;
    ULONGLONG g_lastHeartbeat=0;
    bool g_hasBaseline=false,g_inFlight=false;
    std::mutex g_syncMutex;
    std::atomic<bool> g_syncConflict{
        false
    }
    ;
    bool g_applyingRemote=false;
    std::wstring wide(const std::string& s) {
        if(s.empty()) return {
        }
        ;
        int n=MultiByteToWideChar(CP_UTF8,0,s.data(),(int)s.size(),nullptr,0);
        std::wstring out(n,L'\0');
        if(n) MultiByteToWideChar(CP_UTF8,0,s.data(),(int)s.size(),out.data(),n);
        return out;
    }
    std::string utf8(const std::wstring& s) {
        if(s.empty()) return {
        }
        ;
        int n=WideCharToMultiByte(CP_UTF8,0,s.data(),(int)s.size(),nullptr,0,nullptr,nullptr);
        std::string out(n,'\0');
        if(n) WideCharToMultiByte(CP_UTF8,0,s.data(),(int)s.size(),out.data(),n,nullptr,nullptr);
        return out;
    }
    std::string controlText(HWND h) {
        int n=GetWindowTextLengthW(h);
        std::wstring s((size_t)n+1,L'\0');
        GetWindowTextW(h,s.data(),n+1);
        s.resize(n);
        return utf8(s);
    }
    void setStatus(const std::string& s) {
        if(g_status) SetWindowTextW(g_status,wide(s).c_str());
    }
    void postStatus(const std::string& s) {
        if (!g_window) return;
        auto* message = new std::string(s);
        if (!PostMessageW(g_window, WM_REMOTE_TEXT, 0, (LPARAM)message)) delete message;
    }
    std::string jsonEscape(const std::string& s) {
        std::string o;
        o.reserve(s.size()+8);
        for(unsigned char c:s) {
            switch(c) {
                case '"':o+="\\\"";
                break;
                case '\\':o+="\\\\";
                break;
                case '\n':o+="\\n";
                break;
                case '\r':o+="\\r";
                break;
                case '\t':o+="\\t";
                break;
                default: if(c<32) {
                    char b[7];
                    std::snprintf(b,sizeof(b),"\\u%04x",c);
                    o+=b;
                }
                else o+=(char)c;
            }
        }
        return o;
    }
    bool jsonNumber(const std::string& src,const std::string& key,std::uint64_t& value,size_t from=0) {
        const std::string needle="\""+key+"\"";
        size_t p=src.find(needle,from);
        if(p==std::string::npos)return false;
        p=src.find(':',p+needle.size());
        if(p==std::string::npos)return false;
        ++p;
        while(p<src.size()&&(src[p]==' '||src[p]=='\t'))++p;
        size_t end=p;
        while(end<src.size()&&src[end]>='0'&&src[end]<='9')++end;
        if(end==p)return false;
        try{
            value=std::stoull(src.substr(p,end-p));
            return true;
        }
        catch(...){
            return false;
        }
    }
    bool jsonString(const std::string& src,const std::string& key,std::string& value,size_t from=0) {
        const std::string needle="\""+key+"\"";
        size_t p=src.find(needle,from);
        if(p==std::string::npos) return false;
        p=src.find(':',p+needle.size());
        if(p==std::string::npos) return false;
        p=src.find('"',p+1);
        if(p==std::string::npos) return false;
        value.clear();
        for(++p;p<src.size();++p) {
            char c=src[p];
            if(c=='"') return true;
            if(c=='\\' && p+1<src.size()) {
                char e=src[++p];
                if(e=='n') value+='\n';
                else if(e=='r') value+='\r';
                else if(e=='t') value+='\t';
                else if(e=='"'||e=='\\'||e=='/') value+=e;
                else if(e=='u' && p+4<src.size()) {
                    p+=4;
                    value+='?';
                }
                else value+=e;
            }
            else value+=c;
        }
        return false;
    }
    std::string http(const wchar_t* method,const std::string& path,const std::string& body={
    }
    ,bool authenticated=true,const std::string& bearer={
    }
    ) {
        HINTERNET session=WinHttpOpen(L"AxoConnect/1.0",WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
        WINHTTP_NO_PROXY_NAME,WINHTTP_NO_PROXY_BYPASS,0);
        if(!session) return "{\"error\":\"Could not initialise Windows networking.\"}";
        WinHttpSetTimeouts(session,8000,8000,12000,12000);
        HINTERNET connect=WinHttpConnect(session,kHost,INTERNET_DEFAULT_HTTPS_PORT,0);
        if(!connect) {
            WinHttpCloseHandle(session);
            return "{\"error\":\"Could not connect to Axolotl Connect.\"}";
        }
        std::wstring wpath=wide(path);
        HINTERNET request=WinHttpOpenRequest(connect,method,wpath.c_str(),nullptr,WINHTTP_NO_REFERER,
        WINHTTP_DEFAULT_ACCEPT_TYPES,WINHTTP_FLAG_SECURE);
        if(!request) {
            WinHttpCloseHandle(connect);
            WinHttpCloseHandle(session);
            return "{\"error\":\"Could not open request.\"}";
        }
        std::wstring headers=L"Content-Type: application/json\r\n";
        const std::string& credential=bearer.empty()?g_token:bearer;
        if(authenticated&&!credential.empty()) headers+=L"Authorization: Bearer "+wide(credential)+L"\r\n";
        WinHttpAddRequestHeaders(request,headers.c_str(),(DWORD)-1,WINHTTP_ADDREQ_FLAG_ADD);
        BOOL sent=WinHttpSendRequest(request,WINHTTP_NO_ADDITIONAL_HEADERS,0,
        body.empty()?WINHTTP_NO_REQUEST_DATA:(LPVOID)body.data(),(DWORD)body.size(),(DWORD)body.size(),0);
        std::string response;
        if(sent && WinHttpReceiveResponse(request,nullptr)) {
            DWORD available=0;
            while(WinHttpQueryDataAvailable(request,&available)&&available) {
                std::string chunk(available,'\0');
                DWORD read=0;
                if(!WinHttpReadData(request,chunk.data(),available,&read)||!read) break;
                chunk.resize(read);
                response+=chunk;
                if(response.size()>2*1024*1024) {
                    response="{\"error\":\"Server response exceeded the 2 MiB limit.\"}";
                    break;
                }
            }
        }
        else response="{\"error\":\"Network request failed. Check your connection and try again.\"}";
        WinHttpCloseHandle(request);
        WinHttpCloseHandle(connect);
        WinHttpCloseHandle(session);
        return response;
    }
    bool hasError(const std::string& s,std::string& error) {
        if(jsonString(s,"error",error)) return true;
        return false;
    }
    void loadFile() {
        if(g_file.empty()) return;
        std::ifstream in(g_file,std::ios::binary);
        if(!in) {
            setStatus("Could not open "+g_file.u8string());
            return;
        }
        std::string s((std::istreambuf_iterator<char>(in)),{
        }
        );
        if(s.size()>8*1024*1024) {
            setStatus("File exceeds the 8 MiB editor limit.");
            return;
        }
        g_applyingRemote=true;
        SetWindowTextW(g_editor,wide(s).c_str());
        g_applyingRemote=false;
        SetWindowTextW(g_path,wide(g_file.u8string()).c_str());
        setStatus("Opened "+g_file.filename().u8string());
    }
    bool saveFile() {
        if(g_file.empty()) {
            wchar_t path[MAX_PATH]=L"program.axo";
            OPENFILENAMEW ofn{
            }
            ;
            ofn.lStructSize=sizeof(ofn);
            ofn.hwndOwner=g_window;
            ofn.lpstrFilter=L"Axolotl source (*.axo;*.trg)\0*.axo;*.trg\0All files (*.*)\0*.*\0";
            ofn.lpstrFile=path;
            ofn.nMaxFile=MAX_PATH;
            ofn.Flags=OFN_OVERWRITEPROMPT|OFN_PATHMUSTEXIST;
            if(!GetSaveFileNameW(&ofn)) return false;
            g_file=path;
        }
        std::string s=controlText(g_editor);
        std::ofstream out(g_file,std::ios::binary|std::ios::trunc);
        if(!out) {
            setStatus("Could not save the current file.");
            return false;
        }
        out.write(s.data(),(std::streamsize)s.size());
        if(!out) {
            setStatus("Save failed.");
            return false;
        }
        SetWindowTextW(g_path,wide(g_file.u8string()).c_str());
        setStatus("Saved "+g_file.filename().u8string());
        return true;
    }
    bool sendSocket(const std::string& packet) {
        std::lock_guard<std::mutex> lock(g_socketMutex);
        if(!g_socket||g_socketStop) return false;
        return WinHttpWebSocketSend(g_socket,WINHTTP_WEB_SOCKET_UTF8_MESSAGE_BUFFER_TYPE,
        (PVOID)packet.data(),(DWORD)packet.size())==NO_ERROR;
    }
    void sendSnapshot(const char* type) {
        if(g_socketStop||g_syncConflict) return;
        const std::string path=g_file.empty()?"main.axo":g_file.filename().u8string();
        const std::string text=controlText(g_editor);
        std::lock_guard<std::mutex> syncLock(g_syncMutex);
        if(g_inFlight||text==g_lastSent) return;
        const std::string operation="win-"+std::to_string(++g_operationCounter);
        std::string packet="{\"type\":\""+std::string(type)+"\",\"payload\":{\"path\":\""+
        jsonEscape(path)+"\",\"text\":\""+jsonEscape(text)+"\",\"baseRevision\":"+std::to_string(g_revision)+
        ",\"operationId\":\""+operation+"\"}}";
        if(sendSocket(packet)){
            g_inFlight=true;
            g_inFlightText=text;
            g_inFlightOperationId=operation;
        }
    }
    void socketLoop(std::string room,std::string access) {
        HINTERNET session=WinHttpOpen(L"Axolotl-Connect/1.0",WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
        WINHTTP_NO_PROXY_NAME,WINHTTP_NO_PROXY_BYPASS,0);
        if(!session) {
            postStatus("CONNECT_ERROR: Could not initialise Windows networking.");
            return;
        }
        WinHttpSetTimeouts(session,8000,8000,12000,1500);
        HINTERNET connect=WinHttpConnect(session,kHost,INTERNET_DEFAULT_HTTPS_PORT,0);
        if(!connect) {
            postStatus("CONNECT_ERROR: Could not reach the Axolotl Connect relay.");
            WinHttpCloseHandle(session);
            return;
        }
        std::wstring path=L"/api/rooms/"+wide(room)+L"/ws";
        HINTERNET request=connect?WinHttpOpenRequest(connect,L"GET",path.c_str(),nullptr,
        WINHTTP_NO_REFERER,WINHTTP_DEFAULT_ACCEPT_TYPES,WINHTTP_FLAG_SECURE):nullptr;
        if(!request) {
            postStatus("CONNECT_ERROR: Could not create the secure room connection request.");
            WinHttpCloseHandle(connect);
            WinHttpCloseHandle(session);
            return;
        }
        std::wstring auth=L"Authorization: Bearer "+wide(access)+L"\r\n";
        WinHttpAddRequestHeaders(request,auth.c_str(),(DWORD)-1,WINHTTP_ADDREQ_FLAG_ADD);
        WinHttpSetOption(request,WINHTTP_OPTION_UPGRADE_TO_WEB_SOCKET,nullptr,0);
        if(!WinHttpSendRequest(request,WINHTTP_NO_ADDITIONAL_HEADERS,0,WINHTTP_NO_REQUEST_DATA,0,0,0)||
        !WinHttpReceiveResponse(request,nullptr)) {
            postStatus("CONNECT_ERROR: WebSocket handshake failed. Check your sign-in and room access.");
            WinHttpCloseHandle(request);
            WinHttpCloseHandle(connect);
            WinHttpCloseHandle(session);
            return;
        }
        HINTERNET ws=WinHttpWebSocketCompleteUpgrade(request,0);
        WinHttpCloseHandle(request);
        if(!ws) {
            postStatus("CONNECT_ERROR: The relay did not upgrade the connection to WebSocket.");
            WinHttpCloseHandle(connect);
            WinHttpCloseHandle(session);
            return;
        }
        {
            std::lock_guard<std::mutex> lock(g_socketMutex);
            g_socket=ws;
        }
        g_lastHeartbeat=0;
        postStatus("CONNECTED: Live project sync is active.");
        std::string messageBuffer;
        while(!g_socketStop) {
            char buffer[8192];
            DWORD received=0;
            WINHTTP_WEB_SOCKET_BUFFER_TYPE type{
            }
            ;
            DWORD result=WinHttpWebSocketReceive(ws,buffer,sizeof(buffer),&received,&type);
            if(result==ERROR_WINHTTP_TIMEOUT) continue;
            if(result!=NO_ERROR) break;
            if(type==WINHTTP_WEB_SOCKET_CLOSE_BUFFER_TYPE) break;
            if(type!=WINHTTP_WEB_SOCKET_UTF8_MESSAGE_BUFFER_TYPE && type!=WINHTTP_WEB_SOCKET_UTF8_FRAGMENT_BUFFER_TYPE) continue;
            messageBuffer.append(buffer,received);
            if(type!=WINHTTP_WEB_SOCKET_UTF8_MESSAGE_BUFFER_TYPE) continue;
            std::string packet=std::move(messageBuffer);
            messageBuffer.clear();
            std::string kind;
            jsonString(packet,"type",kind);
            if(kind=="connected") {
                std::string content;
                const std::string current=g_file.empty()?"main.axo":g_file.filename().u8string();
                const size_t fileEntry=packet.find("\""+jsonEscape(current)+"\"");
                std::uint64_t remoteRevision=0;
                const bool hasRemote=fileEntry!=std::string::npos&&jsonString(packet,"content",content,fileEntry);
                if(hasRemote)jsonNumber(packet,"revision",remoteRevision,fileEntry);
                const std::string local=controlText(g_editor);
                bool sendLocal=false,applyRemote=false,conflict=false;
                {
                    std::lock_guard<std::mutex> lock(g_syncMutex);
                    const bool localChanged=g_hasBaseline&&local!=g_lastSent;
                    const bool remoteChanged=g_hasBaseline&&hasRemote&&content!=g_lastSent;
                    if(!g_hasBaseline) {
                        if(!hasRemote||content.empty()){
                            g_lastSent=content;
                            g_hasBaseline=true;
                            g_revision=remoteRevision;
                            sendLocal=!local.empty();
                        }
                        else if(local.empty()||local==content){
                            g_lastSent=content;
                            g_hasBaseline=true;
                            g_revision=remoteRevision;
                            applyRemote=local!=content;
                        }
                        else {
                            conflict=true;
                            g_syncConflict=true;
                            g_revision=remoteRevision;
                            g_lastSent=content;
                            g_hasBaseline=true;
                        }
                    }
                    else if(localChanged&&remoteChanged&&local!=content){
                        conflict=true;
                        g_syncConflict=true;
                        g_revision=remoteRevision;
                        g_lastSent=content;
                        g_hasBaseline=true;
                    }
                    else if(localChanged&&!remoteChanged){
                        g_revision=remoteRevision;
                        sendLocal=true;
                    }
                    else {
                        g_lastSent=hasRemote?content:"";
                        g_hasBaseline=true;
                        g_revision=remoteRevision;
                        applyRemote=local!=g_lastSent;
                    }
                    g_inFlight=false;
                    g_inFlightOperationId.clear();
                    g_inFlightText.clear();
                }
                if(conflict) {
                    if(hasRemote&&!g_file.empty()){
                        std::ofstream backup(g_file.string()+".room-conflict",std::ios::binary|std::ios::trunc);
                        backup.write(content.data(),(std::streamsize)content.size());
                    }
                    postStatus("SYNC CONFLICT: Your local file is preserved. The room copy was saved beside it as .room-conflict.");
                }
                else if(applyRemote) PostMessageW(g_window,WM_REMOTE_TEXT,1,(LPARAM)new std::string(content));
                else if(sendLocal&&g_window) PostMessageW(g_window,WM_SEND_SNAPSHOT,0,0);
            }
            else if(kind=="ack") {
                std::string operation;
                std::uint64_t revision=0;
                jsonString(packet,"operationId",operation);
                jsonNumber(packet,"revision",revision);
                std::lock_guard<std::mutex> lock(g_syncMutex);
                if(g_inFlight&&operation==g_inFlightOperationId){
                    g_revision=revision;
                    g_lastSent=g_inFlightText;
                    g_hasBaseline=true;
                    g_inFlight=false;
                    g_inFlightOperationId.clear();
                    g_inFlightText.clear();
                }
            }
            else if(kind=="conflict") {
                std::string path,text;
                std::uint64_t revision=0;
                if(jsonString(packet,"path",path)&&jsonString(packet,"content",text)) {
                    jsonNumber(packet,"revision",revision);
                    const std::string current=g_file.empty()?"main.axo":g_file.filename().u8string();
                    if(path==current){
                        {
                            std::lock_guard<std::mutex> lock(g_syncMutex);
                            g_revision=revision;
                            g_lastSent=text;
                            g_hasBaseline=true;
                            g_inFlight=false;
                            g_inFlightOperationId.clear();
                            g_inFlightText.clear();
                            g_syncConflict=true;
                        }
                        if(!g_file.empty()){
                            std::ofstream backup(g_file.string()+".room-conflict",std::ios::binary|std::ios::trunc);
                            backup.write(text.data(),(std::streamsize)text.size());
                        }
                        postStatus("SYNC CONFLICT: Local edits kept; room version saved as .room-conflict. Resolve manually before continuing.");
                    }
                }
            }
            else if(kind=="file_create") {
                std::string incomingPath,text;
                if(jsonString(packet,"path",incomingPath)&&jsonString(packet,"text",text)) {
                    const std::filesystem::path relative=std::filesystem::u8path(incomingPath);
                    if(!incomingPath.empty()&&relative.filename().u8string()==incomingPath&&incomingPath!="."&&incomingPath!=".."&&text.size()<=48*1024) {
                        const auto folder=g_file.empty()?std::filesystem::current_path():g_file.parent_path();
                        std::ofstream out(folder/relative,std::ios::binary|std::ios::trunc);
                        if(out){
                            out.write(text.data(),(std::streamsize)text.size());
                            PostMessageW(g_window,WM_REMOTE_TEXT,0,(LPARAM)new std::string("Received shared file: "+incomingPath));
                        }
                    }
                }
            }
            else if(kind=="edit"||kind=="snapshot") {
                std::string incomingPath,text;
                if(jsonString(packet,"path",incomingPath)&&jsonString(packet,"text",text)) {
                    std::string current=g_file.empty()?"main.axo":g_file.filename().u8string();
                    if(incomingPath==current) {
                        std::uint64_t revision=0;
                        jsonNumber(packet,"revision",revision);
                        bool apply=false,conflict=false;
                        {
                            std::lock_guard<std::mutex> lock(g_syncMutex);
                            const std::string local=controlText(g_editor);
                            if(g_hasBaseline&&local!=g_lastSent&&local!=text){
                                g_syncConflict=true;
                                conflict=true;
                                g_revision=revision;
                                g_lastSent=text;
                                g_hasBaseline=true;
                            }
                            else {
                                g_revision=revision;
                                g_lastSent=text;
                                g_hasBaseline=true;
                                apply=local!=text;
                            }
                        }
                        if(conflict){
                            if(!g_file.empty()){
                                std::ofstream backup(g_file.string()+".room-conflict",std::ios::binary|std::ios::trunc);
                                backup.write(text.data(),(std::streamsize)text.size());
                            }
                            postStatus("SYNC CONFLICT: Local edits kept; room version saved as .room-conflict.");
                        }
                        else if(apply)PostMessageW(g_window,WM_REMOTE_TEXT,1,(LPARAM)new std::string(text));
                    }
                }
            }
        }
        {
            std::lock_guard<std::mutex> lock(g_socketMutex);
            if(g_socket==ws)g_socket=nullptr;
        }
        WinHttpWebSocketClose(ws,WINHTTP_WEB_SOCKET_SUCCESS_CLOSE_STATUS,nullptr,0);
        WinHttpCloseHandle(ws);
        WinHttpCloseHandle(connect);
        WinHttpCloseHandle(session);
        if(!g_socketStop) postStatus("DISCONNECTED: Rejoin the room to resume synchronisation.");
    }
    void startSocket() {
        if(g_socketThread.joinable()) {
            g_socketStop=true;
            g_socketThread.join();
        }
        g_socketStop=false;
        const std::string room=g_roomId,token=g_roomToken;
        g_socketThread=std::thread([room,token]{
            unsigned attempt=0;
            while(!g_socketStop){
                socketLoop(room,token);
                if(g_socketStop)break;
                const DWORD delay=std::min<DWORD>(30000,1000u<<std::min<unsigned>(attempt++,5));
                postStatus("DISCONNECTED: Reconnecting securely…");
                for(DWORD elapsed=0;elapsed<delay&&!g_socketStop;elapsed+=100)Sleep(100);
            }
        }
        );
    }
    void refreshRooms() {
        std::string response=http(L"GET","/api/rooms/list");
        std::string error;
        if(hasError(response,error)){
            setStatus(error);
            return;
        }
        SendMessageW(g_rooms,LB_RESETCONTENT,0,0);
        size_t p=response.find("\"rooms\"");
        if(p==std::string::npos){
            setStatus("No rooms were returned.");
            return;
        }
        p=response.find('[',p);
        while(p!=std::string::npos && p<response.size() && response[p]!=']') {
            size_t a=response.find('{',p);
            if(a==std::string::npos)break;
            size_t b=response.find('}',a);
            if(b==std::string::npos)break;
            std::string obj=response.substr(a,b-a+1),id,name,visibility;
            if(jsonString(obj,"id",id)&&jsonString(obj,"name",name)) {
                jsonString(obj,"visibility",visibility);
                std::string line=name+"  ["+id+"]  "+visibility;
                SendMessageW(g_rooms,LB_ADDSTRING,0,(LPARAM)wide(line).c_str());
            }
            p=b+1;
        }
        setStatus("Room list refreshed.");
    }
    void auth(bool registering) {
        const std::string user=controlText(g_user),pass=controlText(g_pass),totp=controlText(g_totp);
        if(user.empty()||pass.empty()){
            setStatus("Enter your username and password.");
            return;
        }
        std::string body="{\"username\":\""+jsonEscape(user)+"\",\"password\":\""+jsonEscape(pass)+"\"";
        if(!totp.empty()) body+=",\"totp\":\""+jsonEscape(totp)+"\"";
        body+="}";
        std::string response=http(L"POST",registering?"/api/auth/register":"/api/auth/login",body,false),error;
        if(hasError(response,error)){
            setStatus(error);
            return;
        }
        if(registering){
            setStatus("Account created. Sign in to continue.");
            return;
        }
        if(!jsonString(response,"token",g_token)){
            setStatus("Sign-in response did not contain a session token.");
            return;
        }
        std::string name;
        jsonString(response,"username",name);
        setStatus("Signed in as "+name+". Loading rooms...");
        refreshRooms();
    }
    void createRoom() {
        if(g_token.empty()){
            setStatus("Sign in first.");
            return;
        }
        std::string name=controlText(g_roomName);
        if(name.empty())name="My Axolotl project";
        int index=(int)SendMessageW(g_visibility,CB_GETCURSEL,0,0);
        const char* values[]={
            "public","friends","private"
        }
        ;
        std::string visibility=values[std::clamp(index,0,2)];
        std::string password=controlText(g_roomPass);
        std::string body="{\"name\":\""+jsonEscape(name)+"\",\"visibility\":\""+visibility+"\"";
        if(visibility=="private"&&!password.empty()) body+=",\"password\":\""+jsonEscape(password)+"\"";
        body+="}";
        std::string response=http(L"POST","/api/rooms",body),error;
        if(hasError(response,error)){
            setStatus(error);
            return;
        }
        std::string id,owner;
        if(!jsonString(response,"roomId",id)||!jsonString(response,"ownerToken",owner)){
            setStatus("Room creation returned incomplete data.");
            return;
        }
        g_roomId=id;
        g_roomToken=owner;
        {
            std::lock_guard<std::mutex> lock(g_syncMutex);
            g_revision=0;
            g_lastSent.clear();
            g_hasBaseline=false;
            g_inFlight=false;
            g_inFlightOperationId.clear();
            g_syncConflict=false;
        }
        startSocket();
        setStatus("Created room "+id+". Connecting live sync...");
        refreshRooms();
    }
    void joinRoom() {
        if(g_token.empty()){
            setStatus("Sign in first.");
            return;
        }
        std::string id=controlText(g_roomCode);
        if(id.empty()) {
            int index=(int)SendMessageW(g_rooms,LB_GETCURSEL,0,0);
            if(index==LB_ERR){
                setStatus("Enter a room ID or select a room.");
                return;
            }
            wchar_t line[512]{
            }
            ;
            SendMessageW(g_rooms,LB_GETTEXT,index,(LPARAM)line);
            std::string value=utf8(line);
            size_t a=value.rfind('['),b=value.rfind(']');
            if(a==std::string::npos||b<=a){
                setStatus("Could not read the selected room ID.");
                return;
            }
            id=value.substr(a+1,b-a-1);
        }
        std::transform(id.begin(),id.end(),id.begin(),[](unsigned char c){
            return (char)std::toupper(c);
        }
        );
        std::string password=controlText(g_roomPass);
        std::string response=http(L"POST","/api/rooms/"+id+"/join","{\"password\":\""+jsonEscape(password)+"\"}"),error;
        if(hasError(response,error)){
            setStatus(error);
            return;
        }
        std::string participant;
        if(!jsonString(response,"participantToken",participant)){
            setStatus("Join response did not contain a participant token.");
            return;
        }
        g_roomId=id;
        g_roomToken=participant;
        {
            std::lock_guard<std::mutex> lock(g_syncMutex);
            g_revision=0;
            g_lastSent.clear();
            g_hasBaseline=false;
            g_inFlight=false;
            g_inFlightOperationId.clear();
            g_syncConflict=false;
        }
        startSocket();
        setStatus("Joined room "+id+". Connecting live sync...");
    }
    void shareFile() {
        if(g_socketStop||g_roomId.empty()) {
            setStatus("Join a room before sharing a file.");
            return;
        }
        wchar_t path[MAX_PATH]{
        }
        ;
        OPENFILENAMEW ofn{
        }
        ;
        ofn.lStructSize=sizeof(ofn);
        ofn.hwndOwner=g_window;
        ofn.lpstrFilter=L"All files (*.*)\0*.*\0Axolotl source (*.axo;*.trg)\0*.axo;*.trg\0";
        ofn.lpstrFile=path;
        ofn.nMaxFile=MAX_PATH;
        ofn.Flags=OFN_FILEMUSTEXIST|OFN_PATHMUSTEXIST;
        if(!GetOpenFileNameW(&ofn)) return;
        std::filesystem::path source=path;
        std::error_code ec;
        const auto size=std::filesystem::file_size(source,ec);
        if(ec||size>48*1024) {
            setStatus("Shared files must be no larger than 48 KiB.");
            return;
        }
        std::ifstream input(source,std::ios::binary);
        if(!input) {
            setStatus("Could not read the selected file.");
            return;
        }
        std::string contents((std::istreambuf_iterator<char>(input)),{
        }
        );
        const std::string name=source.filename().u8string();
        const std::string packet="{\"type\":\"file_create\",\"payload\":{\"path\":\""+jsonEscape(name)+"\",\"text\":\""+jsonEscape(contents)+"\"}}";
        if(packet.size()>60000) {
            setStatus("This file is too large to share in one room transfer.");
            return;
        }
        if(!sendSocket(packet)) {
            setStatus("The room connection is not ready. Rejoin the room and try again.");
            return;
        }
        setStatus("Shared file "+name+" with room "+g_roomId+".");
    }
    void layout(HWND w) {
        RECT r{
        }
        ;
        GetClientRect(w,&r);
        int width=r.right;
        const int m=14,g=8,fieldW=230;
        MoveWindow(g_user,m,48,fieldW,26,TRUE);
        MoveWindow(g_pass,m+fieldW+g,48,fieldW,26,TRUE);
        MoveWindow(g_totp,m+2*(fieldW+g),48,120,26,TRUE);
        MoveWindow(GetDlgItem(w,ID_REGISTER),m,82,100,30,TRUE);
        MoveWindow(GetDlgItem(w,ID_LOGIN),m+108,82,100,30,TRUE);
        MoveWindow(g_roomName,m,132,160,26,TRUE);
        MoveWindow(g_roomPass,m+168,132,145,26,TRUE);
        MoveWindow(g_visibility,m+321,132,105,26,TRUE);
        MoveWindow(GetDlgItem(w,ID_CREATE),m+434,132,92,28,TRUE);
        MoveWindow(GetDlgItem(w,ID_REFRESH),m+534,132,82,28,TRUE);
        MoveWindow(GetDlgItem(w,ID_RENAME),m+624,132,94,28,TRUE);
        MoveWindow(g_rooms,m,170,340,108,TRUE);
        MoveWindow(g_roomCode,m,284,120,26,TRUE);
        MoveWindow(GetDlgItem(w,ID_JOIN),m+128,284,100,28,TRUE);
        MoveWindow(g_path,m+360,170,std::max(100,width-m-370),25,TRUE);
        MoveWindow(GetDlgItem(w,ID_OPEN),m+360,201,80,28,TRUE);
        MoveWindow(GetDlgItem(w,ID_SAVE),m+448,201,80,28,TRUE);
        MoveWindow(GetDlgItem(w,ID_SHARE),m+536,201,100,28,TRUE);
        MoveWindow(GetDlgItem(w,ID_RESOLVE),m+644,201,150,28,TRUE);
        const int editorHeight = std::max<int>(100, static_cast<int>(r.bottom) - 286);
        MoveWindow(g_editor,m+360,236,std::max(100,width-m-370),editorHeight,TRUE);
        MoveWindow(g_status,m,324,std::max(100,width-2*m),25,TRUE);
    }
    LRESULT CALLBACK proc(HWND w,UINT msg,WPARAM wp,LPARAM lp) {
        if(msg==WM_CREATE) {
            g_window=w;
            auto make=[&](DWORD ex,const wchar_t* cls,const wchar_t* text,DWORD style,int id) {
                return CreateWindowExW(ex,cls,text,WS_CHILD|WS_VISIBLE|style,0,0,100,26,w,(HMENU)(INT_PTR)id,GetModuleHandleW(nullptr),nullptr);
            }
            ;
            CreateWindowExW(0,L"STATIC",L"AXOLOTL CONNECT  ·  WINDOWS",WS_CHILD|WS_VISIBLE,14,14,420,24,w,nullptr,GetModuleHandleW(nullptr),nullptr);
            g_user=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_AUTOHSCROLL,ID_USER);
            g_pass=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_PASSWORD|ES_AUTOHSCROLL,ID_PASS);
            g_totp=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_AUTOHSCROLL,ID_TOTP);
            SendMessageW(g_user,EM_SETCUEBANNER,TRUE,(LPARAM)L"Username");
            SendMessageW(g_pass,EM_SETCUEBANNER,TRUE,(LPARAM)L"Password");
            SendMessageW(g_totp,EM_SETCUEBANNER,TRUE,(LPARAM)L"2FA code (optional)");
            make(0,L"BUTTON",L"Register",BS_PUSHBUTTON,ID_REGISTER);
            make(0,L"BUTTON",L"Sign in",BS_DEFPUSHBUTTON,ID_LOGIN);
            g_roomName=make(WS_EX_CLIENTEDGE,L"EDIT",L"My Axolotl project",ES_AUTOHSCROLL,ID_ROOM_NAME);
            g_roomPass=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_PASSWORD|ES_AUTOHSCROLL,ID_ROOM_PASS);
            SendMessageW(g_roomPass,EM_SETCUEBANNER,TRUE,(LPARAM)L"Private room password (optional)");
            g_visibility=make(0,L"COMBOBOX",L"",CBS_DROPDOWNLIST|WS_VSCROLL,ID_VISIBILITY);
            SendMessageW(g_visibility,CB_ADDSTRING,0,(LPARAM)L"Public");
            SendMessageW(g_visibility,CB_ADDSTRING,0,(LPARAM)L"Friends");
            SendMessageW(g_visibility,CB_ADDSTRING,0,(LPARAM)L"Private");
            SendMessageW(g_visibility,CB_SETCURSEL,2,0);
            make(0,L"BUTTON",L"Create room",BS_PUSHBUTTON,ID_CREATE);
            make(0,L"BUTTON",L"Refresh",BS_PUSHBUTTON,ID_REFRESH);
            make(0,L"BUTTON",L"Rename room",BS_PUSHBUTTON,ID_RENAME);
            g_rooms=make(WS_EX_CLIENTEDGE,L"LISTBOX",L"",LBS_NOTIFY|WS_VSCROLL,ID_ROOMS);
            g_roomCode=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_AUTOHSCROLL,ID_ROOM_CODE);
            SendMessageW(g_roomCode,EM_SETCUEBANNER,TRUE,(LPARAM)L"Room ID");
            make(0,L"BUTTON",L"Join room",BS_PUSHBUTTON,ID_JOIN);
            g_path=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_AUTOHSCROLL,ID_PATH);
            make(0,L"BUTTON",L"Open",BS_PUSHBUTTON,ID_OPEN);
            make(0,L"BUTTON",L"Save",BS_PUSHBUTTON,ID_SAVE);
            make(0,L"BUTTON",L"Share file",BS_PUSHBUTTON,ID_SHARE);
            make(0,L"BUTTON",L"Keep local & publish",BS_PUSHBUTTON,ID_RESOLVE);
            g_editor=make(WS_EX_CLIENTEDGE,L"EDIT",L"",ES_MULTILINE|ES_AUTOVSCROLL|ES_AUTOHSCROLL|WS_VSCROLL|WS_HSCROLL,ID_EDITOR);
            SendMessageW(g_editor,EM_SETLIMITTEXT,8*1024*1024,0);
            g_status=make(0,L"STATIC",L"Sign in to Axolotl Connect. The editor syncs the active file with your room.",SS_LEFT,ID_STATUS);
            SendMessageW(g_editor,WM_SETFONT,(WPARAM)GetStockObject(ANSI_FIXED_FONT),TRUE);
            SetTimer(w,1,700, nullptr);
            layout(w);
            return 0;
        }
        if(msg==WM_SIZE){
            layout(w);
            return 0;
        }
        if(msg==WM_SEND_SNAPSHOT){
            sendSnapshot("snapshot");
            return 0;
        }
        if(msg==WM_TIMER&&wp==1) {
            if(!g_socketStop) {
                sendSnapshot("edit");
                const ULONGLONG now=GetTickCount64();
                if(now-g_lastHeartbeat>=15000&&sendSocket("{\"type\":\"heartbeat\"}"))g_lastHeartbeat=now;
            }
            return 0;
        }
        if(msg==WM_REMOTE_TEXT) {
            std::unique_ptr<std::string> value((std::string*)lp);
            if(!value)return 0;
            if(wp==1) {
                g_applyingRemote=true;
                SetWindowTextW(g_editor,wide(*value).c_str());
                g_applyingRemote=false;
                {
                    std::lock_guard<std::mutex> lock(g_syncMutex);
                    g_lastSent=*value;
                    g_hasBaseline=true;
                }
                if(!g_file.empty()) {
                    std::ofstream out(g_file,std::ios::binary|std::ios::trunc);
                    out.write(value->data(),(std::streamsize)value->size());
                }
            }
            else setStatus(*value);
            return 0;
        }
        if(msg==WM_COMMAND) {
            switch(LOWORD(wp)) {
                case ID_REGISTER:auth(true);
                return 0;
                case ID_LOGIN:auth(false);
                return 0;
                case ID_CREATE:createRoom();
                return 0;
                case ID_REFRESH:refreshRooms();
                return 0;
                case ID_JOIN:joinRoom();
                return 0;
                case ID_RENAME:{
                    if(g_roomId.empty()||g_roomToken.empty()){
                        setStatus("Create or join a room first.");
                        return 0;
                    }
                    std::string name=controlText(g_roomName);
                    std::string response=http(L"POST","/api/rooms/"+g_roomId+"/admin/rename","{\"name\":\""+jsonEscape(name)+"\"}",true,g_roomToken),error;
                    if(hasError(response,error)){
                        setStatus(error);
                        return 0;
                    }
                    setStatus("Room renamed to "+name+".");
                    refreshRooms();
                    return 0;
                }
                case ID_OPEN:{
                    wchar_t path[MAX_PATH]{
                    }
                    ;
                    OPENFILENAMEW ofn{
                    }
                    ;
                    ofn.lStructSize=sizeof(ofn);
                    ofn.hwndOwner=w;
                    ofn.lpstrFilter=L"Axolotl source (*.axo;*.trg)\0*.axo;*.trg\0All files (*.*)\0*.*\0";
                    ofn.lpstrFile=path;
                    ofn.nMaxFile=MAX_PATH;
                    ofn.Flags=OFN_FILEMUSTEXIST;
                    if(GetOpenFileNameW(&ofn)){
                        g_file=path;
                        loadFile();
                        {
                            std::lock_guard<std::mutex> lock(g_syncMutex);
                            g_revision=0;
                            g_lastSent.clear();
                            g_hasBaseline=false;
                            g_inFlight=false;
                            g_inFlightOperationId.clear();
                            g_syncConflict=false;
                        }
                        if(!g_roomId.empty())sendSocket("{\"type\":\"resync\"}");
                    }
                    return 0;
                }
                case ID_SAVE:saveFile();
                return 0;
                case ID_SHARE:shareFile();
                return 0;
                case ID_RESOLVE:{
                    {
                        std::lock_guard<std::mutex> lock(g_syncMutex);
                        if(!g_syncConflict){
                            setStatus("There is no unresolved room conflict.");
                            return 0;
                        }
                        g_syncConflict=false;
                    }
                    sendSnapshot("edit");
                    setStatus("Publishing your local merged version…");
                    return 0;
                }
                case ID_EDITOR:
                if(HIWORD(wp)==EN_CHANGE&&!g_applyingRemote)SetTimer(w,1,700,nullptr);
                return 0;
            }
        }
        if(msg==WM_DESTROY) {
            KillTimer(w,1);
            // The desktop client keeps its bearer token only in memory. Revoke
            // it before process exit so closing the window is a real sign-out.
            if(!g_token.empty()){
                http(L"POST","/api/auth/logout","{}",true,g_token);
                g_token.clear();
            }
            g_socketStop=true;
            // The socket thread owns the WebSocket handle. Let its bounded receive
            // timeout observe the stop flag and close the handle itself; closing it
            // here would race WinHttpWebSocketReceive on the same handle.
            if(g_socketThread.joinable())g_socketThread.join();
            PostQuitMessage(0);
            return 0;
        }
        return DefWindowProcW(w,msg,wp,lp);
    }
}
int WINAPI wWinMain(HINSTANCE instance,HINSTANCE,PWSTR commandLine,int) {
    INITCOMMONCONTROLSEX controls{
        sizeof(controls),ICC_STANDARD_CLASSES
    }
    ;
    InitCommonControlsEx(&controls);
    WNDCLASSEXW wc{
        sizeof(wc)
    }
    ;
    wc.lpfnWndProc=proc;
    wc.hInstance=instance;
    wc.hCursor=LoadCursorW(nullptr,IDC_ARROW);
    wc.hbrBackground=CreateSolidBrush(RGB(20,15,30));
    wc.lpszClassName=L"AxolotlConnectWindows";
    wc.hIcon=LoadIconW(instance,MAKEINTRESOURCEW(IDI_AXOLOTL));
    wc.hIconSm=LoadIconW(instance,MAKEINTRESOURCEW(IDI_AXOLOTL));
    if(!wc.hIcon) wc.hIcon=LoadIconW(nullptr,IDI_APPLICATION);
    RegisterClassExW(&wc);
    HWND w=CreateWindowExW(0,wc.lpszClassName,L"Axolotl Connect for Windows",
    WS_OVERLAPPEDWINDOW|WS_VISIBLE,CW_USEDEFAULT,CW_USEDEFAULT,1050,760,nullptr,nullptr,instance,nullptr);
    if(!w)return 1;
    if(commandLine&&*commandLine) {
        std::wstring p=commandLine;
        if(p.size()>1&&p.front()==L'"'&&p.back()==L'"')p=p.substr(1,p.size()-2);
        g_file=p;
        loadFile();
    }
    MSG m{
    }
    ;
    while(GetMessageW(&m,nullptr,0,0)>0){
        TranslateMessage(&m);
        DispatchMessageW(&m);
    }
    return (int)m.wParam;
}
