import com.example.shkalakomglazgo.MeasurementUnit;
import com.example.shkalakomglazgo.R;
import com.example.shkalakomglazgo.scales.ScaleCatalog;
import com.example.shkalakomglazgo.scales.ScaleCategory;
import com.example.shkalakomglazgo.scales.ScaleSpec;

import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;

/**
 * Build-time exporter for the site. Runs the original Java scale registry and
 * prints its fields, points and bands source data (evaluators remain in the
 * app and are ported to JS separately).
 */
public final class DumpScales {

    public static void main(String[] args) throws Exception {
        StringBuilder out = new StringBuilder();
        out.append("{\n  \"categories\": {\n");
        ScaleCategory[] cats = ScaleCategory.values();
        for (int i = 0; i < cats.length; i++) {
            ScaleCategory c = cats[i];
            out.append("    ").append(q(c.name())).append(": {")
                    .append("\"label\":").append(q(c.label())).append(",")
                    .append("\"description\":").append(q(c.description())).append(",")
                    .append("\"hero\":").append(q(R.nameOf(c.heroDrawable))).append(",")
                    .append("\"color\":").append(q(R.colorName(c.colorRes))).append(",")
                    .append("\"soft\":").append(q(R.colorName(c.softColorRes))).append("}")
                    .append(i < cats.length - 1 ? "," : "").append("\n");
        }
        out.append("  },\n  \"scales\": [\n");
        List<ScaleSpec> specs = ScaleCatalog.all();
        for (int s = 0; s < specs.size(); s++) {
            ScaleSpec spec = specs.get(s);
            out.append("    {\n");
            out.append("      \"tag\":").append(q(spec.tag)).append(",\n");
            out.append("      \"title\":").append(q(spec.title)).append(",\n");
            out.append("      \"subtitle\":").append(q(spec.subtitle)).append(",\n");
            out.append("      \"source\":").append(q(spec.source)).append(",\n");
            out.append("      \"category\":").append(q(spec.category.name())).append(",\n");
            out.append("      \"icon\":").append(q(R.nameOf(spec.iconRes))).append(",\n");
            out.append("      \"fields\": [\n");
            for (int f = 0; f < spec.fields.size(); f++) {
                ScaleSpec.Field field = spec.fields.get(f);
                out.append("        {")
                        .append("\"id\":").append(q(field.id)).append(",")
                        .append("\"label\":").append(q(field.label)).append(",")
                        .append("\"type\":").append(q(field.type.name())).append(",")
                        .append("\"unit\":").append(q(field.unit)).append(",")
                        .append("\"defaultChecked\":").append(field.defaultChecked).append(",")
                        .append("\"points\":").append(field.checkPoints).append(",")
                        .append("\"optional\":").append(field.optional).append(",")
                        .append("\"requiredChoice\":").append(field.requiredChoice).append(",")
                        .append("\"min\":").append(num(field.min)).append(",")
                        .append("\"max\":").append(num(field.max)).append(",")
                        .append("\"decimals\":").append(field.decimals).append(",")
                        .append("\"unitPrefKey\":").append(q(field.unitPrefKey == null ? "" : field.unitPrefKey)).append(",")
                        .append("\"options\":").append(strArray(field.options)).append(",")
                        .append("\"optionPoints\":").append(intArray(field.optionPoints)).append(",")
                        .append("\"units\":").append(unitsArray(field.units));
                out.append("}").append(f < spec.fields.size() - 1 ? "," : "").append("\n");
            }
            out.append("      ]\n");
            out.append("    }").append(s < specs.size() - 1 ? "," : "").append("\n");
        }
        out.append("  ]\n}\n");
        Files.write(Paths.get(args[0]), out.toString().getBytes(StandardCharsets.UTF_8));
        System.out.println("Dumped " + specs.size() + " scales to " + args[0]);
    }

    private static String unitsArray(MeasurementUnit[] units) throws Exception {
        if (units == null) return "null";
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < units.length; i++) {
            MeasurementUnit u = units[i];
            b.append("{")
                    .append("\"label\":").append(q(u.label)).append(",")
                    .append("\"hint\":").append(q(u.hint)).append(",")
                    .append("\"key\":").append(q((String) get(u, "key"))).append(",")
                    .append("\"factor\":").append(num((Double) get(u, "factor"))).append(",")
                    .append("\"offset\":").append(num((Double) get(u, "offset"))).append(",")
                    .append("\"decimals\":").append(get(u, "decimals"))
                    .append("}");
            if (i < units.length - 1) b.append(",");
        }
        return b.append("]").toString();
    }

    private static Object get(Object target, String name) throws Exception {
        Field f = target.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return f.get(target);
    }

    private static String strArray(String[] values) {
        if (values == null) return "null";
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < values.length; i++) {
            if (i > 0) b.append(",");
            b.append(q(values[i]));
        }
        return b.append("]").toString();
    }

    private static String intArray(int[] values) {
        if (values == null) return "[]";
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < values.length; i++) {
            if (i > 0) b.append(",");
            b.append(values[i]);
        }
        return b.append("]").toString();
    }

    private static String num(double value) {
        if (Double.isNaN(value)) return "null";
        if (value == Math.rint(value) && Math.abs(value) < 1e15) return Long.toString((long) value);
        return Double.toString(value);
    }

    private static String q(String value) {
        if (value == null) return "null";
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '\\': b.append("\\\\"); break;
                case '"': b.append("\\\""); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                default:
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
            }
        }
        return b.append("\"").toString();
    }
}
