package com.boojumgames.app;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int BOOJUM_BACKGROUND = Color.parseColor("#1B1835");

    @Override
    public void onCreate(Bundle savedInstanceState) {
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
        applySystemBarBackground();
        if (getSupportActionBar() != null) {
            getSupportActionBar().hide();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applySystemBarBackground();
    }

    private void applySystemBarBackground() {
        getWindow().getDecorView().setBackgroundColor(BOOJUM_BACKGROUND);
    }
}
