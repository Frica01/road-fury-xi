package com.frica.roadfuryxi;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;

// HTTP metadata is not a trust root. Only the installed package's signer is trusted;
// Android's package installer independently verifies the APK before replacement.
final class ApkUpdater implements AutoCloseable {
    static final int UNKNOWN_SOURCES=72;
    static final long LIMIT=32L*1024*1024;
    private final Activity activity;
    private final String base;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private boolean busy,closed;
    private Offer pending;
    private File verified;
    private AlertDialog progress;

    ApkUpdater(Activity activity,String gameUrl){
        this.activity=activity;
        this.base=gameUrl+"downloads/";
    }
    static final class Offer {
        final long version,bytes;
        final String sha;
        Offer(long v,long b,String s){version=v;bytes=b;sha=s;}
        static Offer parse(String json,String packageName) throws Exception {
            JSONObject j=new JSONObject(json);
            if(!packageName.equals(j.getString("packageName")))throw new IOException("安装包与当前应用不匹配");
            long v=j.getLong("versionCode"), b=j.getLong("size");
            String sha=j.getString("sha256");
            if(v<=0||v>Integer.MAX_VALUE||b<=0||b>LIMIT||!sha.matches("[0-9a-f]{64}"))throw new IOException("更新信息不合法");
            return new Offer(v,b,sha);
        }
    }
    static long version(PackageInfo p){return Build.VERSION.SDK_INT>=28?p.getLongVersionCode():p.versionCode;}
    static Set<String> certificates(PackageInfo p) throws Exception{
        Signature[] s=Build.VERSION.SDK_INT>=28?(p.signingInfo==null?null:p.signingInfo.getApkContentsSigners()):p.signatures;
        if(s==null||s.length==0)throw new IOException("缺少应用签名");
        Set<String> out=new HashSet<>();
        for(Signature sig:s)out.add(hex(MessageDigest.getInstance("SHA-256").digest(sig.toByteArray())));
        return out;
    }
    private int flags(){return Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;}
    private PackageInfo installed() throws Exception{return activity.getPackageManager().getPackageInfo(activity.getPackageName(),flags());}
    private static String hex(byte[] bytes){StringBuilder b=new StringBuilder();for(byte x:bytes)b.append(String.format(Locale.ROOT,"%02x",x&255));return b.toString();}
    private byte[] readMetadata() throws Exception {
        HttpURLConnection c=connect("android-update.json");
        try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] b=new byte[2048]; int n;while((n=in.read(b))!=-1){if(out.size()+n>8192)throw new IOException("更新信息过大");out.write(b,0,n);}
            return out.toByteArray();
        }finally{c.disconnect();}
    }
    private HttpURLConnection connect(String name) throws Exception{
        // No server supplied URLs, redirects, file://, credentials or external hosts.
        HttpURLConnection c=(HttpURLConnection)new URL(base+name).openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(8000);c.setReadTimeout(12000);c.setUseCaches(false);
        c.setRequestProperty("Accept-Encoding","identity");
        int status=c.getResponseCode();
        if(status!=200){c.disconnect();throw new IOException(status==404?"服务器尚未提供新版 APK":"更新服务器返回 "+status);}
        return c;
    }
    private void verify(File file,Offer offer) throws Exception{
        if(file.length()!=offer.bytes)throw new IOException("安装包长度不符");
        MessageDigest digest=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(file)){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1)digest.update(b,0,n);}
        if(!hex(digest.digest()).equals(offer.sha))throw new IOException("SHA256 校验失败");
        PackageInfo old=installed();
        PackageInfo next=activity.getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(),flags());
        if(next==null||!old.packageName.equals(next.packageName)||version(next)!=offer.version||version(next)<=version(old))throw new IOException("包名或版本不兼容");
        if(!certificates(old).equals(certificates(next)))throw new IOException("签名不同，已阻止安装，原存档不会删除");
    }
    private void ui(Runnable r){activity.runOnUiThread(()->{if(!closed&&!activity.isFinishing()&&!activity.isDestroyed())r.run();});}
    private void message(String title,String message){new AlertDialog.Builder(activity).setTitle(title).setMessage(message).setPositiveButton("确定",null).show();}
    private void startProgress(String s){busy=true;progress=new AlertDialog.Builder(activity).setTitle("ROAD FURY XI · 更新").setMessage(s).setCancelable(false).create();progress.show();}
    private void finishProgress(){busy=false;if(progress!=null){progress.dismiss();progress=null;}}
    void check(){
        if(busy||closed)return;
        startProgress("正在检查原生安装包版本…");
        worker.execute(()->{
            try{
                PackageInfo current=installed();
                Offer o=Offer.parse(new String(readMetadata(),java.nio.charset.StandardCharsets.UTF_8),current.packageName);
                ui(()->{
                    finishProgress();
                    if(o.version<=version(current)){message("已是最新版本","当前 Android 外壳版本："+version(current));return;}
                    new AlertDialog.Builder(activity).setTitle("发现新版 APK").setMessage("当前版本："+version(current)+"\n最新版本："+o.version+"\n下载 "+o.bytes+" 字节；仅接受同包名、同签名的新版本。网页游戏更新不需要重新安装。")
                        .setNegativeButton("稍后",null).setPositiveButton("下载并更新",(d,w)->download(o)).show();
                });
            }catch(Exception e){ui(()->{finishProgress();message("暂不能更新",e.getMessage()==null?"请稍后重试":e.getMessage());});}
        });
    }
    private void download(Offer o){
        if(busy||closed)return;
        startProgress("正在下载并核对安装包…");
        worker.execute(()->{
            File tmp=null;
            try{
                File dir=new File(activity.getCacheDir(),"verified-updates");
                if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("无法创建更新目录");
                tmp=File.createTempFile("candidate-",".apk",dir);
                HttpURLConnection c=connect("ROAD-FURY-XI.apk");
                try(InputStream in=c.getInputStream();OutputStream out=new FileOutputStream(tmp)){
                    byte[] b=new byte[8192];int n;long total=0;
                    while((n=in.read(b))!=-1){total+=n;if(total>o.bytes||total>LIMIT)throw new IOException("安装包超出预期大小");out.write(b,0,n);}
                }finally{c.disconnect();}
                verify(tmp,o);
                File candidate=tmp;
                ui(()->{finishProgress();if(verified!=null)verified.delete();verified=candidate;pending=o;requestInstall();});
                tmp=null;
            }catch(Exception e){ui(()->{finishProgress();message("已阻止更新",e.getMessage()==null?"下载或签名校验失败":e.getMessage());});}
            finally{if(tmp!=null)tmp.delete();}
        });
    }
    private void requestInstall(){
        if(verified==null||pending==null)return;
        if(!activity.getPackageManager().canRequestPackageInstalls()){
            new AlertDialog.Builder(activity).setTitle("允许安装更新").setMessage("Android 需要你授权本应用安装 APK。仅用于本次经过校验的更新，系统仍会要求确认安装。")
                .setNegativeButton("取消",(d,w)->clear()).setPositiveButton("前往设置",(d,w)->{
                    try{activity.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+activity.getPackageName())),UNKNOWN_SOURCES);}
                    catch(Exception e){clear();message("无法打开设置","请在系统设置中允许安装来源后重试。");}
                }).show();
            return;
        }
        launchInstaller();
    }
    private void launchInstaller(){
        if(busy||closed||verified==null||pending==null)return;
        final File file=verified;final Offer offer=pending;
        startProgress("正在重新校验签名…");
        worker.execute(()->{
            try{
                verify(file,offer);
                ui(()->{
                    finishProgress();
                    try{
                        Uri uri=FileProvider.getUriForFile(activity,activity.getPackageName()+".updates",file);
                        Intent intent=new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        activity.startActivity(intent);
                        // Keep the file until next update or process cleanup; installer still reads it.
                    }catch(Exception e){clear();message("无法启动系统安装器","请检查系统安装权限。");}
                });
            }catch(Exception e){ui(()->{finishProgress();clear();message("已阻止更新","安装包重新校验失败");});}
        });
    }
    boolean onActivityResult(int request){
        if(request!=UNKNOWN_SOURCES)return false;
        if(activity.getPackageManager().canRequestPackageInstalls())launchInstaller();
        else {clear();message("更新已取消","未授予安装权限，原游戏不受影响。");}
        return true;
    }
    private void clear(){if(verified!=null)verified.delete();verified=null;pending=null;}
    @Override public void close(){closed=true;worker.shutdownNow();if(progress!=null)progress.dismiss(); /* do not remove files still used by installer */}
}
