import json;T=json.load(open('build/timing.json'));s=T['shots']+[[T['dur'],'']]
print(*[round(a[0]+(b[0]-a[0])*.6,2) for a,b in zip(s,s[1:])])
