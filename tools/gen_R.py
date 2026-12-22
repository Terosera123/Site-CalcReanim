from pathlib import Path
import re
root = Path(r"F:\AD Project\Shkala Kom Glazgo")
out = root / "Site" / "tools" / "java-dump" / "src" / "com" / "example" / "shkalakomglazgo" / "R.java"
drawables = sorted({p.stem for p in (root / "app/src/main/res").glob("drawable*/*.xml")})
colors = sorted(set(re.findall(r'<color name="([^"]+)"', (root / "app/src/main/res/values/colors.xml").read_text(encoding="utf-8"))))
lines = ["package com.example.shkalakomglazgo;", "", "public final class R {"]
lines.append("    public static final class drawable {")
for i, n in enumerate(drawables, 1):
    ident = re.sub(r"[^A-Za-z0-9_]", "_", n)
    lines.append(f"        public static final int {ident} = {i};")
lines.append("    }")
lines.append("    public static final class color {")
for i, n in enumerate(colors, 10001):
    ident = re.sub(r"[^A-Za-z0-9_]", "_", n)
    lines.append(f"        public static final int {ident} = {i};")
lines.append("    }")
lines.append("    private static final java.util.Map<Integer,String> DRAWABLE_NAMES = new java.util.HashMap<>();")
lines.append("    private static final java.util.Map<Integer,String> COLOR_NAMES = new java.util.HashMap<>();")
lines.append("    static {")
for i, n in enumerate(drawables, 1):
    ident = re.sub(r"[^A-Za-z0-9_]", "_", n)
    lines.append(f'        DRAWABLE_NAMES.put(drawable.{ident}, "{ident}");')
for i, n in enumerate(colors, 10001):
    ident = re.sub(r"[^A-Za-z0-9_]", "_", n)
    lines.append(f'        COLOR_NAMES.put(color.{ident}, "{ident}");')
lines.append("    }")
lines.append('    public static String nameOf(int id) { return DRAWABLE_NAMES.getOrDefault(id, "unknown"); }')
lines.append('    public static String colorName(int id) { return COLOR_NAMES.getOrDefault(id, "unknown"); }')
lines.append("}")
out.write_text("\n".join(lines), encoding="utf-8")
print("R.java generated:", len(drawables), "drawables,", len(colors), "colors")
