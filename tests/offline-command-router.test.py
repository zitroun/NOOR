from pathlib import Path
root=Path(__file__).parents[1]
p=root/"app/src/main/java/dz/alislah/app/OfflineCommandRouter.kt"
s=p.read_text()
checks={
 "prayer navigation":"Command(Type.OPEN_TAB, \"prayer\")",
 "qibla navigation":"Command(Type.OPEN_TAB, \"qibla\")",
 "adhkar navigation":"Command(Type.OPEN_TAB, \"adhkar\")",
 "Quran navigation":"Command(Type.OPEN_TAB, \"worship\")",
 "Hijri calendar navigation":"Command(Type.OPEN_TAB, \"calendar\")",
 "task navigation removed":"Command(Type.OPEN_TAB, \"tasks\")",
 "family navigation removed":"Command(Type.OPEN_TAB, \"family\")",
}
for name,needle in checks.items():
    present=needle in s
    if name.endswith("removed"): present=not present
    if not present: raise SystemExit(f"FAIL: {name}")
main=(root/"app/src/main/java/dz/alislah/app/MainActivity.kt").read_text()
service=(root/"app/src/main/java/dz/alislah/app/FloatingBubbleService.kt").read_text()
assert "RecognizerIntent.EXTRA_PREFER_OFFLINE" in main
assert "executeOfflineVoiceCommand(transcript)" in service
assert "OfflineCommandRouter.Type.READ_ZAD" in service
print("NOOR offline Islamic command routing checks passed")
