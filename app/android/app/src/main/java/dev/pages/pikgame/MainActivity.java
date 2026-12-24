package dev.pages.pikgame;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ManHinhPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
