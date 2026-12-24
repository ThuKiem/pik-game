package dev.pages.pikgame;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Nút xoay trong trận: WebView không cho trang gọi screen.orientation.lock(), nên site/may-app.js gọi khoa({huong}) ở đây. Hướng rỗng là trả về theo máy. */
@CapacitorPlugin(name = "ManHinh")
public class ManHinhPlugin extends Plugin {

    @PluginMethod
    public void khoa(PluginCall call) {
        String huong = call.getString("huong", "");
        int kieu = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
        if ("landscape".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
        else if ("portrait".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT;
        final int dat = kieu;
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(dat);
            call.resolve();
        });
    }
}
