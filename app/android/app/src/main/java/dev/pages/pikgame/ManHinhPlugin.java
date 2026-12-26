package dev.pages.pikgame;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Hướng màn hình: WebView không cho trang gọi screen.orientation.lock(), nên site/may-app.js gọi khoa({huong}) ở đây. Hướng rỗng là trả về theo máy;
 *  "landscape", "portrait" cho lật hai chiều; có thêm -primary hoặc -secondary là giữ đúng một chiều, như Chrome. */
@CapacitorPlugin(name = "ManHinh")
public class ManHinhPlugin extends Plugin {

    @PluginMethod
    public void khoa(PluginCall call) {
        String huong = call.getString("huong", "");
        int kieu = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
        if ("landscape".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
        else if ("portrait".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT;
        else if ("landscape-primary".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE;
        else if ("landscape-secondary".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE;
        else if ("portrait-primary".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
        else if ("portrait-secondary".equals(huong)) kieu = ActivityInfo.SCREEN_ORIENTATION_REVERSE_PORTRAIT;
        final int dat = kieu;
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(dat);
            call.resolve();
        });
    }
}
