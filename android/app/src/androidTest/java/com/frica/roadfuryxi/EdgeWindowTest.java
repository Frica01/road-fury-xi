package com.frica.roadfuryxi;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.view.*;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.lifecycle.Lifecycle;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class EdgeWindowTest {
 @Test public void landscapeBothDirectionsAndResume() throws Exception {
  try(ActivityScenario<MainActivity> sc=ActivityScenario.launch(MainActivity.class)){
   for(int orientation:new int[]{ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE,ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE}){
    sc.onActivity(a->a.setRequestedOrientation(orientation));
    Thread.sleep(1800);
    sc.onActivity(a->verify(a));
   }
   sc.moveToState(Lifecycle.State.CREATED);
   sc.moveToState(Lifecycle.State.RESUMED);
   Thread.sleep(1500);
   sc.onActivity(a->verify(a));
  }
 }
 private void verify(MainActivity a){
  FrameLayout content=a.findViewById(android.R.id.content);
  FrameLayout root=(FrameLayout)content.getChildAt(0);
  WebView web=(WebView)root.getChildAt(0);
  assertTrue(web.getWidth()>web.getHeight());
  assertEquals(root.getWidth(),web.getWidth());
  assertEquals(root.getHeight(),web.getHeight());
  assertEquals(0,root.getPaddingLeft()); assertEquals(0,root.getPaddingRight()); assertEquals(0,root.getPaddingTop());
  if(Build.VERSION.SDK_INT>=30){
   assertEquals(WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS,a.getWindow().getAttributes().layoutInDisplayCutoutMode);
   WindowInsets in=a.getWindow().getDecorView().getRootWindowInsets();
   assertNotNull(in);
   assertFalse(in.isVisible(WindowInsets.Type.statusBars()));
   assertFalse(in.isVisible(WindowInsets.Type.navigationBars()));
   android.graphics.Rect full=a.getWindowManager().getCurrentWindowMetrics().getBounds();
   assertEquals(full.width(),root.getWidth());assertEquals(full.height(),root.getHeight());
  }
 }
}
