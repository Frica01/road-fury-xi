package com.frica.roadfuryxi;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
@RunWith(AndroidJUnit4.class)
public class ApkUpdaterTest {
 @Test public void httpsRoadNavigationOnly() {
  assertEquals("https://www.frica01.cn/road/",MainActivity.GAME);
  for(String url:new String[]{"https://www.frica01.cn/road/","https://www.frica01.cn/road","https://www.frica01.cn:443/road/?room=123","https://www.frica01.cn/road/downloads/android-update.json"})
   assertTrue(url,MainActivity.allowed(android.net.Uri.parse(url)));
  for(String url:new String[]{"http://www.frica01.cn/road/","https://road.frica01.cn/","http://www.xueshanshenjiu.com/road-fury-xi/","https://www.frica01.cn/road-other/","https://www.frica01.cn/","https://www.frica01.cn:444/road/","https://user@www.frica01.cn/road/","https://www.frica01.cn/road/../other","https://www.frica01.cn/road/%2e%2e/other","file:///road/"})
   assertFalse(url,MainActivity.allowed(android.net.Uri.parse(url)));
 }
 @Test public void offerStrictlyBoundedAndSamePackage() throws Exception {
  String p="com.frica.roadfuryxi.android";
  String sha="a".repeat(64);
  String good="{\"packageName\":\""+p+"\",\"versionCode\":4,\"size\":123,\"sha256\":\""+sha+"\"}";
  assertEquals(4,ApkUpdater.Offer.parse(good,p).version);
  reject(good,"wrong.package");
  reject(good.replace("\"size\":123","\"size\":999999999"),p);
  reject(good.replace("\"versionCode\":4","\"versionCode\":0"),p);
  reject(good.replace(sha,"bad"),p);
 }
 private void reject(String json,String p){try{ApkUpdater.Offer.parse(json,p);fail("invalid offer accepted");}catch(Exception expected){}}
}
