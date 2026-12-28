# Derives the phase tints and accessible ink colours in lib/phaseTheme.ts from
# the moonii brand deck (Version 1, December 2026, pages 22-23), which replaces
# the older palette. Run: python3 scripts/derive-theme.py
#   accent = the deck's phase colour      soft = the deck's pale phase colour
#   bg     = 7% phase colour over Cream   pill = 14% phase colour over Cream
#   ink    = phase colour darkened toward the deck's Ink until text contrast is
#            >= 4.6:1 on the soft tint and on white (WCAG AA). Words are always
#            ink on light colours, never white on a pastel (deck page 23).
def h2r(h): h=h.lstrip('#'); return [int(h[i:i+2],16) for i in (0,2,4)]
def r2h(c): return '#%02X%02X%02X'%tuple(max(0,min(255,round(x))) for x in c)
def mix(a,b,t): a,b=h2r(a),h2r(b); return r2h([a[i]*t+b[i]*(1-t) for i in range(3)])
def lum(h):
    c=[x/255 for x in h2r(h)]; c=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b): la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+.05)/(lb+.05)
CREAM='#FBF3E3'; INK='#20141C'
P={'menstrual':('#DBA9B7','#F5E3E8'),'follicular':('#DFB48F','#F7E7D9'),'ovulatory':('#B6C8A2','#E5EBDA'),'luteal':('#C1ADD6','#EAE1F2')}
for k,(c,soft) in P.items():
    bg=mix(c,CREAM,0.07); pill=mix(c,CREAM,0.14); t=0
    while True:
        ink=mix(INK,c,t)
        if cr(ink,soft)>=4.6 and cr(ink,'#FFFFFF')>=4.6: break
        t+=0.01
    print(k,dict(bg=bg,accent=c,soft=soft,pill=pill,ink=ink),'ink/soft',round(cr(ink,soft),2),'ink/bg',round(cr(ink,bg),2),'ink-dark/accent',round(cr(INK,c),2))
m=mix(INK,CREAM,0.75); print('muted',m,round(cr(m,CREAM),2))
base_pill=mix('#DBA9B7',CREAM,0.14); print('base pill',base_pill)
t=0
while True:
    ink=mix(INK,'#DBA9B7',t)
    if cr(ink,'#F5E3E8')>=4.6 and cr(ink,'#FFFFFF')>=4.6: break
    t+=0.01
print('base ink',ink)
