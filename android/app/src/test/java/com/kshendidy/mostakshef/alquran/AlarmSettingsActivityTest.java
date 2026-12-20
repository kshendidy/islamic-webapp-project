package com.kshendidy.mostakshef.alquran;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.content.Intent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 28)
public class AlarmSettingsActivityTest {
    @Test
    public void openWebsiteStartsTheTrustedWebActivityWithItsUrlInANewTask() {
        AlarmSettingsActivity activity = Robolectric.buildActivity(AlarmSettingsActivity.class)
                .setup().get();
        Button open = findButton(activity.findViewById(android.R.id.content),
                activity.getString(R.string.open_website));
        assertNotNull(open);
        open.performClick();

        Intent launch = shadowOf(activity).getNextStartedActivity();
        assertNotNull(launch);
        assertEquals(LauncherActivity.class.getName(), launch.getComponent().getClassName());
        assertEquals(Intent.ACTION_VIEW, launch.getAction());
        assertEquals(activity.getString(R.string.launchUrl), launch.getDataString());
        assertTrue((launch.getFlags() & Intent.FLAG_ACTIVITY_NEW_TASK) != 0);
    }

    private static Button findButton(View view, String text) {
        if (view instanceof Button && text.contentEquals(((Button) view).getText())) {
            return (Button) view;
        }
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                Button match = findButton(group.getChildAt(i), text);
                if (match != null) return match;
            }
        }
        return null;
    }
}
