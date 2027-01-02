#!/bin/bash
# Views and likes of a public short right now: tools/views.sh <videoId>. Reads the public page; Zernio's own numbers can lag by hours on a new post.
curl -s -m 25 -A 'Mozilla/5.0' "https://www.youtube.com/shorts/$1" | python3 -I -c '
import re, sys
s = sys.stdin.read(); i = s.find("\"videoDescriptionHeaderRenderer\":{"); s = s[i:i + 5000] if i >= 0 else ""
f = re.findall(r"\"accessibilityText\":\"([^\"]+ (?:views?|likes?))\"", s)
print(sys.argv[1], ", ".join(dict.fromkeys(f)) or "no numbers on the page")' "$1"
