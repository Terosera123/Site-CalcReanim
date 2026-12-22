package org.json;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/** Minimal compile-time stand-in for Android's org.json; never used by the dumper. */
public class JSONObject {
    private final Map<String, Object> values = new HashMap<>();

    public JSONObject put(String key, Object value) throws JSONException {
        values.put(key, value);
        return this;
    }

    public JSONObject put(String key, int value) throws JSONException {
        values.put(key, value);
        return this;
    }

    public JSONObject optJSONObject(String key) {
        Object value = values.get(key);
        return value instanceof JSONObject ? (JSONObject) value : null;
    }

    public Iterator<String> keys() {
        return values.keySet().iterator();
    }

    public int optInt(String key, int fallback) {
        Object value = values.get(key);
        return value instanceof Number ? ((Number) value).intValue() : fallback;
    }

    public double optDouble(String key, double fallback) {
        Object value = values.get(key);
        return value instanceof Number ? ((Number) value).doubleValue() : fallback;
    }

    public String optString(String key, String fallback) {
        Object value = values.get(key);
        return value == null ? fallback : String.valueOf(value);
    }
}
