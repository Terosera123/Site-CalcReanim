import com.example.shkalakomglazgo.scales.ScaleCatalog;
import com.example.shkalakomglazgo.scales.ScaleSpec;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

/** Baseline evaluator outcomes (minimum values, all checks off) for smoke testing the JS port. */
public final class DumpOracle {
    public static void main(String[] args) throws Exception {
        StringBuilder out = new StringBuilder("{\n");
        int i = 0;
        for (ScaleSpec spec : ScaleCatalog.all()) {
            ScaleSpec.Values values = new ScaleSpec.Values();
            for (ScaleSpec.Field f : spec.fields) {
                if (f.type == ScaleSpec.Field.Type.CHECK) {
                    values.putCheck(f.id, f.defaultChecked);
                } else if (f.type == ScaleSpec.Field.Type.CHOICE) {
                    values.putChoice(f.id, 0);
                } else if (!f.optional) {
                    values.putNumber(f.id, f.min);
                }
            }
            ScaleSpec.Outcome o = spec.evaluate(values);
            out.append("  \"").append(spec.tag).append("\": {")
                    .append("\"score\":").append(q(o.score)).append(",")
                    .append("\"interpretation\":").append(q(o.interpretation)).append(",")
                    .append("\"recommendation\":").append(q(o.recommendation)).append(",")
                    .append("\"details\":[");
            for (int d = 0; d < o.details.size(); d++) {
                if (d > 0) out.append(",");
                out.append(q(o.details.get(d)));
            }
            out.append("],\"level\":").append(o.level)
                    .append(",\"scoreValue\":").append(o.scoreValue == null ? "null" : o.scoreValue)
                    .append("}");
            if (++i < ScaleCatalog.count()) out.append(",");
            out.append("\n");
        }
        out.append("}\n");
        Files.write(Paths.get(args[0]), out.toString().getBytes(StandardCharsets.UTF_8));
        System.out.println("Oracle: " + i + " scale outcomes -> " + args[0]);
    }

    private static String q(String value) {
        if (value == null) return "null";
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c == '\\') b.append("\\\\");
            else if (c == '"') b.append("\\\"");
            else if (c == '\n') b.append("\\n");
            else if (c == '\r') b.append("\\r");
            else if (c == '\t') b.append("\\t");
            else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append("\"").toString();
    }
}
