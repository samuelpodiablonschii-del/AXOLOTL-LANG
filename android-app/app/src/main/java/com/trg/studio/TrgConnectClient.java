package com.trg.studio;

import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Small authenticated HTTP client for the TRG Connect service. */
final class TrgConnectClient {
    static final String BASE = "https://trg-connect-relay.trgconnectstudio.workers.dev";
    private TrgConnectClient() {}
    static JSONObject request(String method, String path, JSONObject data, String token) throws Exception {
        HttpURLConnection c=(HttpURLConnection)new URL(BASE+path).openConnection();
        c.setRequestMethod(method); c.setConnectTimeout(10000); c.setReadTimeout(15000);
        c.setRequestProperty("Accept","application/json");
        if(token!=null&&!token.isEmpty()) c.setRequestProperty("Authorization","Bearer "+token);
        if(data!=null){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json; charset=utf-8");try(OutputStream o=c.getOutputStream()){o.write(data.toString().getBytes(StandardCharsets.UTF_8));}}
        int status=c.getResponseCode();InputStream in=status>=400?c.getErrorStream():c.getInputStream();
        ByteArrayOutputStream b=new ByteArrayOutputStream();if(in!=null){byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)b.write(buf,0,n);in.close();}
        c.disconnect();JSONObject result=new JSONObject(b.toString("UTF-8"));
        if(status>=400)throw new IOException(result.optString("error","TRG Connect request failed ("+status+")"));
        return result;
    }
    static JSONObject object(String... pairs) throws Exception {JSONObject o=new JSONObject();for(int i=0;i+1<pairs.length;i+=2)o.put(pairs[i],pairs[i+1]);return o;}
}
