package com.frica.roadfuryxi;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.DisplayCutout;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.*;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

public final class MainActivity extends Activity {
    private static final String GAME = "http://www.xueshanshenjiu.com/road-fury-xi/";
    private static final String HOST = "www.xueshanshenjiu.com";
    private static final int PICK_SAVE = 41;
    private WebView web;
    private FrameLayout root;
    private TextView error;
    private Button retry;
    private boolean busyBack, destroyed;
    private AlertDialog exitDialog;
    private ValueCallback<Uri[]> picker;
    private OnBackInvokedCallback modernBack;
    private int cutL,cutT,cutR,cutB,gestureL,gestureT,gestureR,gestureB;
    private String edgeScript="";
    private boolean pageReady;
    private ApkUpdater updater;

    private static boolean allowed(Uri u) {
        if (u == null || !HOST.equalsIgnoreCase(u.getHost()) || u.getUserInfo() != null) return false;
        String scheme = u.getScheme();
        if (!"http".equals(scheme) && !"https".equals(scheme)) return false;
        int port = u.getPort();
        if (port != -1 && port != ("https".equals(scheme) ? 443 : 80)) return false;
        String p = u.getPath();
        if (p == null || p.contains("..")) return false;
        return p.equals("/road-fury-xi") || p.startsWith("/road-fury-xi/");
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        configureEdgeWindow();
        try (InputStream in=getAssets().open("edge-insets.js"); ByteArrayOutputStream out=new ByteArrayOutputStream()) {
            byte[] buffer=new byte[4096]; int n; while((n=in.read(buffer))!=-1)out.write(buffer,0,n);
            edgeScript=new String(out.toByteArray(),StandardCharsets.UTF_8);
        } catch(java.io.IOException e){throw new IllegalStateException("Missing edge layout asset",e);}
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(13,24,35));
        root.setOnApplyWindowInsetsListener((v,i) -> {
            // The render surface has NO cutout padding. Only UI controls receive insets.
            cutL=cutT=cutR=cutB=gestureL=gestureT=gestureR=gestureB=0;
            if(Build.VERSION.SDK_INT>=28){
                DisplayCutout c=i.getDisplayCutout();
                if(c!=null){cutL=c.getSafeInsetLeft();cutT=c.getSafeInsetTop();cutR=c.getSafeInsetRight();cutB=c.getSafeInsetBottom();}
            }
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets g=i.getInsets(WindowInsets.Type.mandatorySystemGestures());
                gestureL=g.left;gestureT=g.top;gestureR=g.right;gestureB=g.bottom;
                // The keyboard is the only temporary reduction; preserve full game width.
                v.setPadding(0,0,0,i.isVisible(WindowInsets.Type.ime())?i.getInsets(WindowInsets.Type.ime()).bottom:0);
            }else v.setPadding(0,0,0,0);
            pushEdgeInsets();
            return i;
        });
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            modernBack = this::gameBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, modernBack);
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(13,24,35));
        WebSettings s = web.getSettings();
        s.setUserAgentString(s.getUserAgentString()+" RoadFuryXIAndroid/3");
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        // Do not expose JavaScriptInterface, privileged bridge or SSL bypass to HTTP pages.
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                if (!req.isForMainFrame()) return false;
                if (allowed(req.getUrl())) return false;
                Toast.makeText(MainActivity.this,"已阻止离开游戏站点",Toast.LENGTH_SHORT).show();
                return true;
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon) {
                pageReady=false;
                if (!allowed(Uri.parse(url))) {
                    v.stopLoading(); showError("已阻止非游戏页面");
                } else hideError();
            }
            @Override public void onPageFinished(WebView v,String url){
                if(allowed(Uri.parse(url))){pageReady=true;pushEdgeInsets();root.requestApplyInsets();}
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError err) {
                if(req.isForMainFrame()) showError("无法连接游戏服务器，请检查网络后重试。");
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest req,WebResourceResponse res) {
                if(req.isForMainFrame()) showError("游戏服务器返回错误 "+res.getStatusCode());
            }
            @Override public void onReceivedSslError(WebView v,SslErrorHandler handler,SslError err) {
                handler.cancel(); showError("HTTPS 证书验证失败");
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(!allowed(Uri.parse(v.getUrl()==null?"":v.getUrl()))) return false;
                cancelPicker(); picker=cb;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                try{startActivityForResult(intent,PICK_SAVE);return true;}catch(Exception e){cancelPicker();return true;}
            }
        });
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        web.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{if(r-l!=or-ol||b-t!=ob-ot)pushEdgeInsets();});
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setGravity(Gravity.CENTER);panel.setBackgroundColor(Color.rgb(13,24,35));panel.setPadding(24,24,24,24);
        error=new TextView(this);error.setTextColor(Color.WHITE);error.setTextSize(18);error.setGravity(Gravity.CENTER);panel.addView(error);
        retry=new Button(this);retry.setText("重新连接");retry.setOnClickListener(v->{hideError();web.loadUrl(GAME);});panel.addView(retry);
        root.addView(panel,new FrameLayout.LayoutParams(-1,-1));panel.setVisibility(View.GONE);
        updater=new ApkUpdater(this,GAME);
        web.loadUrl(GAME);
        immersive();
    }
    private void showError(String text){if(error==null)return;error.setText(text);((View)error.getParent()).setVisibility(View.VISIBLE);}
    private void hideError(){if(error!=null)((View)error.getParent()).setVisibility(View.GONE);}
    private void configureEdgeWindow(){
        WindowManager.LayoutParams lp=getWindow().getAttributes();
        if(Build.VERSION.SDK_INT>=30)lp.layoutInDisplayCutoutMode=WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        else if(Build.VERSION.SDK_INT>=28)lp.layoutInDisplayCutoutMode=WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(lp);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=29){getWindow().setStatusBarContrastEnforced(false);getWindow().setNavigationBarContrastEnforced(false);}
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
    }
    private void pushEdgeInsets(){
        if(destroyed||!pageReady||web==null||web.getWidth()<=0||web.getHeight()<=0||!allowed(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
        // One-way numeric input only: no JavascriptInterface, native callbacks or privileges.
        String args="("+web.getWidth()+","+web.getHeight()+","+cutL+","+cutT+","+cutR+","+cutB+","+gestureL+","+gestureT+","+gestureR+","+gestureB+")";
        web.evaluateJavascript(edgeScript+args,null);
    }
    private void immersive(){
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}
        }else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f){immersive();if(root!=null)root.requestApplyInsets();}}
    @Override public void onConfigurationChanged(Configuration c){super.onConfigurationChanged(c);configureEdgeWindow();immersive();if(root!=null)root.requestApplyInsets();}
    @Override protected void onResume(){super.onResume();getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);if(web!=null)web.onResume();immersive();if(root!=null)root.requestApplyInsets();}
    @Override protected void onPause(){if(web!=null)web.onPause();CookieManager.getInstance().flush();getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);super.onPause();}
    private void confirmExit(){
        if(destroyed || isFinishing() || (exitDialog!=null&&exitDialog.isShowing()))return;
        exitDialog=new AlertDialog.Builder(this).setTitle("退出 ROAD FURY XI？").setMessage("本地游戏进度将保留。")
            .setNeutralButton("检查 APK 更新",(d,w)->updater.check())
            .setNegativeButton("继续游戏",(d,w)->immersive()).setPositiveButton("退出",(d,w)->finish()).create();
        exitDialog.setOnDismissListener(d->immersive());exitDialog.show();
    }
    private void gameBack(){
        if(destroyed||busyBack)return;
        if(web==null||!allowed(Uri.parse(web.getUrl()==null?"":web.getUrl()))){confirmExit();return;}
        busyBack=true;
        String js="(()=>{const $=id=>document.getElementById(id);for(const id of ['secretKeyboard','landscapeChoice','advancedSettings']){const d=$(id);if(d&&d.open){d.close();return true;}}const r=$('racePause');if(r&&r.open){if(r.dataset.confirm&&$('raceConfirmCancel'))$('raceConfirmCancel').click();else r.close();return true;}const ds=[...document.querySelectorAll('dialog[open]')];if(ds.length){ds[ds.length-1].close();return true;}if(typeof window.roadRaceBack==='function'&&window.roadRaceBack())return true;const b=$('raceMenu');if(document.body.classList.contains('playing')&&b){b.click();return true;}return false;})()";
        web.evaluateJavascript(js,value->{busyBack=false;if(!"true".equals(value))confirmExit();});
    }
    @Override public void onBackPressed(){gameBack();}
    private void cancelPicker(){if(picker!=null){picker.onReceiveValue(null);picker=null;}}
    @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);if(updater!=null&&updater.onActivityResult(req))return;if(req==PICK_SAVE&&picker!=null){ValueCallback<Uri[]> cb=picker;picker=null;cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));}}
    @Override protected void onDestroy(){destroyed=true;if(updater!=null)updater.close();cancelPicker();if(Build.VERSION.SDK_INT>=33&&modernBack!=null)getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(modernBack);if(web!=null){root.removeView(web);web.stopLoading();web.destroy();web=null;}super.onDestroy();}
}
