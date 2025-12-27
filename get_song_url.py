import sys
import json
import yt_dlp

query = " ".join(sys.argv[1:]).strip()

if not query:
    print(json.dumps({"error": "No query provided"}))
    sys.exit(1)

ydl_opts = {
    "format": "bestaudio/best",
    "noplaylist": True,
    "quiet": True,
    "default_search": "ytsearch1",  # يبحث عن أول نتيجة في YouTube
    "extract_flat": False,
}

try:
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(query, download=False)

        # لو كان بحث (ytsearch) فاختيار أول نتيجة
        if "entries" in info:
            info = info["entries"][0]

        # استخراج رابط الصوت فقط (بدون فيديو)
        audio_url = None
        for f in info.get("formats", []):
            if f.get("acodec") != "none" and f.get("vcodec") == "none":
                audio_url = f.get("url")
                break

        if not audio_url:
            raise Exception("No audio stream found")

        result = {
            "title": info.get("title", "Unknown"),
            "url": audio_url
        }

        print(json.dumps(result, ensure_ascii=False))

except Exception as e:
    print(json.dumps({"error": str(e)}))
