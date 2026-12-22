/* ═══════════════════════════════════════════════════════════════════
   maler.c · rechnet die Möbel, Gäste und Wagen des Saalplans als Bilder

   Eigener kleiner Pfadverfolger (keine Bibliothek, kein fremdes Modell,
   CLAUDE.md §0.1): Jeder Gegenstand ist eine Abstandsfunktion in METERN,
   das Licht ein weiches Himmelslicht plus eine große Leuchte vorn links.

   Die Kamera ist GENAU die Projektion von saalP() in admin.html:
     px = (x − y)·cos30·U      py = (x + y)·0,5·U − z·U
   Ein Bild passt deshalb ohne Rechnen auf den Plan. Der Schatten auf dem
   Boden steckt als Deckkraft im Bild (kein eigener Boden).

   gcc -O3 -march=native -ffast-math -o maler maler.c -lm
   ./maler <art> <a> <b> <c> <winkel> <px je m> <proben> <datei.rgba>
   schreibt zuerst „breite höhe ursprung-x ursprung-y“ auf stdout.
   ═══════════════════════════════════════════════════════════════════ */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z){ V r = { x, y, z }; return r; }
static inline V add(V a, V b){ return v(a.x+b.x, a.y+b.y, a.z+b.z); }
static inline V sub(V a, V b){ return v(a.x-b.x, a.y-b.y, a.z-b.z); }
static inline V mul(V a, float s){ return v(a.x*s, a.y*s, a.z*s); }
static inline V had(V a, V b){ return v(a.x*b.x, a.y*b.y, a.z*b.z); }
static inline float dot(V a, V b){ return a.x*b.x + a.y*b.y + a.z*b.z; }
static inline float len(V a){ return sqrtf(dot(a, a)); }
static inline V norm(V a){ return mul(a, 1.f / len(a)); }
static inline float mx(float a, float b){ return a > b ? a : b; }
static inline float mn(float a, float b){ return a < b ? a : b; }
static inline float cl(float a, float b, float c){ return mn(mx(a, b), c); }
static unsigned long long saat = 88172645463325252ULL;
static inline float zuf(void){ saat ^= saat << 13; saat ^= saat >> 7; saat ^= saat << 17; return (saat >> 40) * (1.f / 16777216.f); }

/* Grundformen */
static inline float kugel(V p, V c, float r){ return len(sub(p, c)) - r; }
static inline float kasten(V p, V c, V h, float r){
  float x = fabsf(p.x-c.x)-h.x+r, y = fabsf(p.y-c.y)-h.y+r, z = fabsf(p.z-c.z)-h.z+r;
  float ax = mx(x,0), ay = mx(y,0), az = mx(z,0);
  return sqrtf(ax*ax+ay*ay+az*az) + mn(mx(x, mx(y, z)), 0) - r;
}
static inline float stab(V p, V a, V b, float r0, float r1){
  V pa = sub(p, a), ba = sub(b, a); float h = cl(dot(pa, ba) / dot(ba, ba), 0, 1);
  return len(sub(pa, mul(ba, h))) - (r0 + (r1 - r0) * h);
}
static inline float scheibe(V p, V c, float r, float h, float k){
  float d = hypotf(p.x-c.x, p.y-c.y) - r + k, z = fabsf(p.z-c.z) - h + k;
  return hypotf(mx(d,0), mx(z,0)) + mn(mx(d, z), 0) - k;
}
static inline float radk(V p, V c, float r, float h, float k){ /* Achse y */
  float d = hypotf(p.x-c.x, p.z-c.z) - r + k, z = fabsf(p.y-c.y) - h + k;
  return hypotf(mx(d,0), mx(z,0)) + mn(mx(d, z), 0) - k;
}
static inline float weich(float a, float b, float k){ float h = mx(k - fabsf(a-b), 0) / k; return mn(a, b) - h*h*k*.25f; }

enum { HOLZ=1, DUNKEL, POLSTER, HAUT, HAAR, HEMD, HOSE, SCHUH, WEISS, GLAS, REIFEN, CHROM, LICHT, ROT, STAHL, TOPF, BLATT, ERDE, TELLER, ESSEN, SAUCE, SCHWARZ, MESSING, ROTLICHT };
static int ART; static float A, B, C, WC = 1, WS = 0; static int VAR;
#define NIMM(d_, m_) do{ float _d = (d_); if(_d < d){ d = _d; *m = (m_); } }while(0)

static float stuhl(V p, int *m){
  float d = 1e9;
  V q = p; q.y = fabsf(q.y);
  NIMM(stab(q, v(.185,.18,.0), v(.165,.165,.44), .012,.018), HOLZ);
  NIMM(stab(q, v(-.185,.185,.0), v(-.165,.17,.44), .012,.018), HOLZ);
  NIMM(stab(q, v(.165,.165,.44), v(.225,.165,.80), .018,.013), HOLZ);
  NIMM(kasten(p, v(0,0,.435), v(.19,.19,.018), .012), HOLZ);
  NIMM(kasten(p, v(-.005,0,.472), v(.20,.20,.032), .03), POLSTER);
  float b = p.y*p.y*.55f;                          /* Lehne: gebogen */
  V l = p; l.x += b - (p.z-.68f)*.16f;
  NIMM(kasten(l, v(.215,0,.70), v(.022,.195,.125), .02) * .85f, POLSTER);
  return d;
}
static float mensch(V p, int *m){
  float d = 1e9; int var = VAR - 1;
  float breit = var == 1 ? .92f : 1.f;
  V q = p; q.y = fabsf(q.y);
  /* Rumpf */
  float r = stab(p, v(.055,0,.58), v(.02,0,.80), .125f*breit, .125f*breit);
  r = weich(r, stab(q, v(.015,.0,.93), v(.02,.145f*breit,.965), .10f, .06f), .10f);
  r = weich(r, stab(q, v(.02,.17f*breit,.95), v(-.05,.215f*breit,.72), .052f, .043f), .04f);
  r = weich(r, stab(q, v(-.05,.215f*breit,.72), v(-.24,.13,.795), .042f, .033f), .03f);
  NIMM(r, HEMD);
  NIMM(kugel(q, v(-.275,.115,.80), .036f), HAUT);
  /* Beine */
  float h = stab(q, v(.05,.075,.545), v(-.33,.09,.545), .082f, .062f);
  h = weich(h, stab(q, v(-.33,.09,.53), v(-.27,.09,.10), .06f, .043f), .04f);
  NIMM(h, HOSE);
  NIMM(stab(q, v(-.26,.09,.045), v(-.39,.10,.035), .042f, .035f), SCHUH);
  /* Kopf */
  NIMM(stab(p, v(.02,0,1.0), v(.0,0,1.10), .045f, .045f), HAUT);
  float k = weich(kugel(p, v(-.012,0,1.215), .098f), kugel(p, v(-.035,0,1.165), .072f), .05f);
  k = weich(k, stab(p, v(-.108,0,1.20), v(-.12,0,1.185), .012f, .015f), .02f);
  NIMM(k, HAUT);
  if(var == 0){ float s = kugel(p, v(.008,0,1.237), .106f); s = mx(s, -(p.z - 1.19f + (p.x+.02f)*-.9f)); NIMM(s * .8f, HAAR); }
  else if(var == 1){
    float s = weich(kugel(p, v(.012,0,1.235), .110f), stab(p, v(.055,0,1.19), v(.085,0,1.00), .085f, .06f), .06f);
    s = mx(s, -(p.z - 1.24f - (p.x+.045f)*-3.f)); NIMM(s * .5f, HAAR); }
  else { float s = kugel(p, v(.012,0,1.236), .108f); s = mx(s, -(p.z - 1.215f + (p.x+.02f)*-.9f)); s = mn(s, kugel(p, v(.085,0,1.31), .048f)); NIMM(s * .8f, HAAR); }
  return d;
}
static float wagen(V p, int *m){            /* Länge x 0..4,7 · quer y 0..1,95 (1,95 = Straße) · Höhe 2,35 */
  float d = 1e9; float yb = p.y - .975f;
  float k = kasten(p, v(1.62,.975,1.36), v(1.60,.965,.99), .11);            /* Kofferraum */
  float f = kasten(p, v(3.80,.975,.78), v(.88,.965,.42), .13);              /* Vorderwagen */
  float kab = kasten(p, v(3.35,.975,1.50), v(.95,.93,.62), .12);
  float sch = (p.x - 4.27f) * .80f + (p.z - 1.16f) * .60f;                   /* schräge Scheibe */
  kab = mx(kab, sch);
  float rumpf = weich(weich(k, kab, .06f), f, .10f);
  float rand = 1e9;
  rand = mn(hypotf(p.x-.95f, p.z-.38f), hypotf(p.x-3.72f, p.z-.38f)) - .455f;
  if(fabsf(yb) > .62f) rumpf = mx(rumpf, -rand);
  NIMM(rumpf, WEISS);
  /* Räder beidseitig */
  V q = p; q.y = .975f - fabsf(yb) * -1.f; q.y = fabsf(yb);
  for(int i = 0; i < 2; i++){ float cx = i ? 3.72f : .95f;
    NIMM(radk(q, v(cx,.84,.38), .375f, .115f, .05f), REIFEN);
    NIMM(radk(q, v(cx,.90,.38), .235f, .062f, .02f), CHROM);
    float w = atan2f(p.z-.38f, p.x-cx), sp = fabsf(sinf(w*2.5f)); if(hypotf(p.x-cx, p.z-.38f) < .20f && hypotf(p.x-cx, p.z-.38f) > .07f && sp < .42f && fabsf(yb) > .94f && *m == CHROM) *m = SCHWARZ; }
  /* Lichter, Stoßfänger, Grill, Spiegel */
  NIMM(kasten(p, v(4.64,.975,.47), v(.075,.90,.09), .05), SCHWARZ);
  V s = p; s.y = fabsf(yb);
  NIMM(kasten(s, v(4.63,.72,.86), v(.055,.17,.075), .04), LICHT);
  NIMM(kasten(p, v(4.665,.975,.80), v(.02,.42,.055), .02), SCHWARZ);
  NIMM(kasten(s, v(3.86,1.05,1.36), v(.045,.07,.12), .04), SCHWARZ);
  NIMM(kasten(s, v(3.10,.965,1.03), v(.08,.02,.016), .01), SCHWARZ);
  NIMM(kasten(s, v(.03,.82,1.0), v(.03,.06,.16), .02), ROTLICHT);
  if(d < .02f && *m == WEISS){
    if(p.z > 1.20f && sch > -.03f && p.x > 3.55f && fabsf(yb) < .84f) *m = GLAS;                      /* Frontscheibe */
    if(fabsf(yb) > .86f && p.x > 2.94f && p.z > 1.24f && p.z < 1.90f && sch < -.10f) *m = GLAS;     /* Seitenfenster */
    if(fabsf(yb) > .90f && p.z > .40f && p.z < 2.1f && (fabsf(p.x-2.80f) < .008f || fabsf(p.x-1.42f) < .008f)) *m = SCHWARZ;
    if(p.z < .47f) *m = SCHWARZ;
  }
  return d;
}
static float szene(V p, int *m){
  float d = 1e9; *m = 0;
  if(ART == 'w') return wagen(p, m);
  if(ART == 's'){                                    /* Stuhl (VAR 0) oder besetzter Stuhl (1..3) */
    V q = v(p.x*WC + p.y*WS, -p.x*WS + p.y*WC, p.z);
    d = stuhl(q, m); if(VAR){ int m2 = 0; float e = mensch(q, &m2); if(e < d){ d = e; *m = m2; } } return d;
  }
  if(ART == 'r'){                                    /* runder Tisch: A = Radius */
    NIMM(scheibe(p, v(0,0,.732), A, .018f, .010f), HOLZ);
    NIMM(scheibe(p, v(0,0,.36), .034f, .355f, .004f), DUNKEL);
    float rr = hypotf(p.x, p.y), hf = .012f + .05f*expf(-rr*rr*90.f);
    NIMM(scheibe(p, v(0,0,.012), mn(A*.55f,.34f), hf, .010f) * .7f, DUNKEL); return d; }
  if(ART == 'e'){                                    /* eckig: A,B = halbe Maße */
    NIMM(kasten(p, v(0,0,.732), v(A,B,.018), .010), HOLZ);
    V q = v(fabsf(p.x), fabsf(p.y), p.z);
    NIMM(kasten(q, v(0,B-.07f,.68), v(A-.07f,.011,.034), .004), HOLZ); NIMM(kasten(q, v(A-.07f,0,.68), v(.011,B-.07f,.034), .004), HOLZ);
    NIMM(stab(q, v(A-.05f,B-.05f,.02), v(A-.075f,B-.075f,.70), .017,.028), HOLZ); return d; }
  if(ART == 'p'){                                    /* Pflanze im Topf */
    float r = .15f + (p.z)*.13f; float t = (hypotf(p.x,p.y) - r) * .9f; t = mx(t, fabsf(p.z-.20f)-.20f); NIMM(t, TOPF);
    NIMM(scheibe(p, v(0,0,.395), .175f, .012f, .004f), ERDE);
    for(int i = 0; i < 17; i++){ float w = i*2.399f, h = .62f + .055f*i, u = .40f - .017f*i, c = cosf(w), s = sinf(w);
      V a = v(c*.02f, s*.02f, .40f), b = v(c*u*.55f, s*u*.55f, h), e = v(c*u, s*u, h - .02f);
      NIMM(stab(p, a, b, .006f, .004f), BLATT);
      V o = sub(p, mul(add(b, e), .5f)); float lu = o.x*c + o.y*s, lq = -o.x*s + o.y*c; float bl = lu*.45f + o.z;
      float el = sqrtf(lu*lu/(.150f*.150f) + lq*lq/(.075f*.075f) + bl*bl/(.012f*.012f)); NIMM((el - 1.f) * .011f / mx(1.f, 1.f) , BLATT); }
    return d; }
  if(ART == 't'){                                    /* Gedeck: Teller mit Essen, Glas */
    float rr = hypotf(p.x, p.y);
    NIMM(scheibe(p, v(0,0,.008), .118f, .006f, .004f), TELLER);
    float rand = hypotf(rr-.108f, p.z-.017f) - .006f; NIMM(rand, TELLER);
    NIMM(kugel(v(p.x,p.y,p.z*1.9f), v(.012,.008,.03), .048f)*.5f, ESSEN);
    NIMM(kugel(v(p.x,p.y,p.z*1.6f), v(-.040,-.018,.028), .028f)*.5f, BLATT);
    NIMM(kugel(v(p.x,p.y,p.z*1.6f), v(-.018,.048,.028), .022f)*.5f, SAUCE);
    return d; }
  if(ART == 'h'){                                    /* Herdmodul 1 × 0,7 m, Front nach +y */
    NIMM(kasten(p, v(0,0,.45), v(.498,.35,.45), .012), STAHL);
    if(p.y > .335f && d < .02f){ if(p.z > .16f && p.z < .62f && fabsf(p.x) < .38f) *m = GLAS; if(p.z > .76f && p.z < .80f) *m = SCHWARZ; }
    NIMM(stab(p, v(-.36,.385,.68), v(.36,.385,.68), .012,.012), CHROM);
    for(int i = 0; i < 4; i++){ float a = i&1 ? .23f : -.23f, b = i&2 ? .16f : -.16f; NIMM(fabsf(scheibe(p, v(a,b,.912), .10f, .008f, .004f)) , SCHWARZ);
      NIMM(radk(p, v(-.3f+.2f*i,.36,.845), .022f,.018f,.004f), SCHWARZ); }
    { float r = hypotf(p.x+.23f, p.y+.16f); NIMM(mx(mx(r-.115f, fabsf(p.z-1.0f)-.08f), -mx(r-.105f, -(p.z-.94f))), CHROM); NIMM(scheibe(p, v(-.23,-.16,1.04), .104f,.004f,.002f), SAUCE); }
    { float r = hypotf(p.x-.23f, p.y-.16f); NIMM(mx(mx(r-.12f, fabsf(p.z-.945f)-.025f), -mx(r-.11f, -(p.z-.93f))), SCHWARZ); NIMM(stab(p, v(.23,.28,.955), v(.23,.47,.985), .010f,.012f), SCHWARZ); NIMM(scheibe(p, v(.23,.16,.935), .085f,.005f,.004f), ESSEN); }
    return d; }
  if(ART == 'b'){                                    /* Barhocker */
    NIMM(scheibe(p, v(0,0,.745), .175f, .032f, .028f), POLSTER); NIMM(scheibe(p, v(0,0,.36), .022f, .35f, .002f), MESSING);
    NIMM(scheibe(p, v(0,0,.012), .19f, .012f, .008f), MESSING); float rr = hypotf(p.x,p.y); NIMM(hypotf(rr-.13f, p.z-.27f)-.009f, MESSING); NIMM(stab(p, v(-.13,0,.27), v(.13,0,.27), .007f,.007f), MESSING); return d; }
  return d;
}
/* Holzmaserung und Farben */
static float rausch(float x, float y){ int i = floorf(x), j = floorf(y); float f = x-i, g = y-j; f = f*f*(3-2*f); g = g*g*(3-2*g);
  #define HA(a,b) (((((a)*374761393u + (b)*668265263u) ^ 0x5bd1e995u) * 1274126177u >> 8 & 0xffff) / 65535.f)
  float a = HA((unsigned)i,(unsigned)j), b = HA((unsigned)i+1,(unsigned)j), c = HA((unsigned)i,(unsigned)j+1), d = HA((unsigned)i+1,(unsigned)j+1);
  return a + (b-a)*f + (c-a)*g + (a-b-c+d)*f*g; }
static V farbe(int m, V p, float *glanz){
  *glanz = 0;
  static const V hemd[3] = { {.10f,.22f,.42f}, {.72f,.16f,.13f}, {.80f,.58f,.14f} };
  static const V haut[3] = { {.72f,.47f,.34f}, {.80f,.56f,.43f}, {.40f,.23f,.15f} };
  static const V haar[3] = { {.075f,.045f,.03f}, {.30f,.14f,.055f}, {.02f,.017f,.016f} };
  static const V hose[3] = { {.05f,.055f,.075f}, {.07f,.09f,.15f}, {.16f,.13f,.10f} };
  int k = VAR > 0 ? VAR - 1 : 0;
  switch(m){
    case HOLZ: { float g = rausch(p.x*3.f+7, p.y*42.f + rausch(p.x*2.f, p.y*5.f)*4.f) *.6f + rausch(p.x*9.f, p.y*150.f)*.4f;
      if(ART == 's') g = .45f; float br = ART == 'e' || ART == 'r' ? .92f + .12f*rausch(floorf(p.y/.12f)*7.3f, 3.f) : .75f;
      *glanz = .05f; return mul(v(.52f,.30f,.145f), (.72f + .5f*g) * br); }
    case DUNKEL: *glanz = .06f; return v(.035f,.032f,.03f);
    case POLSTER: return ART == 'b' ? v(.20f,.075f,.035f) : v(.075f,.20f,.165f);
    case HAUT: return haut[k]; case HAAR: *glanz = .03f; return haar[k]; case HEMD: return hemd[k]; case HOSE: return hose[k];
    case SCHUH: return v(.05f,.03f,.02f);
    case WEISS: *glanz = .07f; return v(.84f,.84f,.83f);
    case GLAS: *glanz = .14f; return v(.025f,.035f,.045f);
    case REIFEN: return v(.022f,.022f,.024f); case CHROM: *glanz = .55f; return v(.52f,.53f,.55f);
    case LICHT: *glanz = .1f; return v(.95f,.95f,.90f); case ROTLICHT: return v(.60f,.03f,.02f);
    case STAHL: *glanz = .30f; return v(.42f,.43f,.44f);
    case TOPF: return v(.60f,.58f,.54f); case ERDE: return v(.06f,.04f,.025f);
    case BLATT: *glanz = .04f; return mul(v(.075f,.24f,.065f), .7f + .7f*rausch(p.x*14.f+3, p.z*14.f));
    case TELLER: *glanz = .06f; return v(.86f,.85f,.82f); case ESSEN: return v(.62f,.30f,.09f); case SAUCE: return v(.55f,.07f,.035f);
    case MESSING: *glanz = .45f; return v(.62f,.43f,.17f);
    default: return v(.02f,.02f,.022f);
  }
}
static V normale(V p){ int m; const float e = .0006f; float k0 = szene(add(p, v(e,-e,-e)), &m), k1 = szene(add(p, v(-e,-e,e)), &m), k2 = szene(add(p, v(-e,e,-e)), &m), k3 = szene(add(p, v(e,e,e)), &m);
  return norm(v(k0-k1-k2+k3, -k0-k1+k2+k3, -k0+k1-k2+k3)); }
static float RAD, ZM; static V MIT;
/* 1 = Gegenstand, 2 = Boden, 0 = Himmel */
static int strahl(V o, V r, float *t, int *m){
  float s = 0, tb = r.z < -1e-5f ? -o.z / r.z : 1e9; int nah = 0;
  V oc = sub(o, MIT); float b = dot(oc, r), c = dot(oc, oc) - RAD*RAD, q = b*b - c;
  if(q > 0){ float w = sqrtf(q), ein = mx(-b - w, 0), aus = -b + w; if(aus > 0){ s = ein;
    for(int i = 0; i < 160 && s < mn(aus, tb); i++){ float d = szene(add(o, mul(r, s)), m); if(d < .0005f){ nah = 1; break; } s += d * .92f; } } }
  if(nah){ *t = s; return 1; } if(tb < 1e8){ *t = tb; return 2; } return 0; }
static V himmel(V r){ float w = .55f + .45f * cl(r.z, 0, 1); V f = v(.98f*w, .97f*w, .98f*w);
  float g = mx(dot(r, norm(v(-.25f,.9f,.55f))), 0); g = g*g*g; return add(f, mul(v(1.f,.90f,.76f), g*.9f)); }
static V kosinus(V n){ float a = 6.2831853f*zuf(), z = 2*zuf()-1, r = sqrtf(mx(0,1-z*z)); return norm(add(n, v(r*cosf(a)*.999f, r*sinf(a)*.999f, z*.999f))); }
static V sonne(void){ V l = norm(v(-.42f,.62f,1.05f)); return norm(add(l, mul(v(zuf()-.5f, zuf()-.5f, zuf()-.5f), .30f))); }
static const V SONNE = { 1.65f, 1.52f, 1.32f };
static V weg(V p, V n, int tiefe);
static V treffer(V p, V r, int m, int tiefe){
  V n = normale(p); float gl; V f = farbe(m, p, &gl);
  V o = add(p, mul(n, .0022f));
  if(gl > 0){ float fr = gl + (1-gl)*powf(1 - mx(-dot(n, r), 0), 5) * (m == CHROM || m == GLAS || m == WEISS ? 1.f : .4f);
    if(zuf() < fr){ V s = sub(r, mul(n, 2*dot(r, n))); s = norm(add(s, mul(v(zuf()-.5f,zuf()-.5f,zuf()-.5f), m == GLAS || m == WEISS || m == CHROM ? .06f : .30f)));
      V tint = (m == CHROM || m == STAHL || m == MESSING) ? mul(f, 1.6f) : v(1,1,1); float t; int m2; int k = tiefe > 0 ? strahl(o, s, &t, &m2) : 0;
      V L = k == 1 ? treffer(add(o, mul(s, t)), s, m2, tiefe-1) : k == 2 ? v(.30f,.24f,.19f) : himmel(s); return had(tint, L); } }
  return had(f, weg(o, n, tiefe)); }
static V weg(V o, V n, int tiefe){
  V e = v(0,0,0); float t; int m; V l = sonne(); float c = dot(n, l);
  if(c > 0 && strahl(o, l, &t, &m) != 1) e = add(e, mul(SONNE, c));
  V r = kosinus(n); int k = strahl(o, r, &t, &m);
  if(k == 0) e = add(e, himmel(r)); else if(k == 2) e = add(e, v(.34f,.27f,.21f)); else if(tiefe > 0) e = add(e, treffer(add(o, mul(r, t)), r, m, tiefe-1));
  return e; }
static float ton(float x){ x = mx(x * .50f, 0); x = (x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f); return powf(cl(x,0,1), 1.f/2.2f); }
int main(int n, char **a){
  if(n < 9) return 1; ART = a[1][0]; A = atof(a[2]); B = atof(a[3]); C = atof(a[4]); VAR = (int)C;
  float w = atof(a[5]) * .017453293f; WC = cosf(w); WS = sinf(w); float U = atof(a[6]); int spp = atoi(a[7]);
  float X0,X1,Y0,Y1,Z1;
  if(ART == 'w'){ X0=0;X1=4.75f;Y0=-.1f;Y1=2.05f;Z1=2.4f; } else if(ART=='s'){ X0=Y0=-.44f;X1=Y1=.44f;Z1=VAR?1.40f:.86f; }
  else if(ART=='p'){ X0=Y0=-.5f;X1=Y1=.5f;Z1=1.62f; } else if(ART=='t'){ X0=Y0=-.13f;X1=Y1=.13f;Z1=.06f; } else if(ART=='h'){ X0=-.5f;X1=.5f;Y0=-.35f;Y1=.5f;Z1=1.1f; }
  else if(ART=='b'){ X0=Y0=-.2f;X1=Y1=.2f;Z1=.79f; } else { X0=-A;X1=A;Y0=ART=='r'?-A:-B;Y1=-Y0;Z1=.76f; }
  MIT = v((X0+X1)/2,(Y0+Y1)/2,Z1/2); RAD = len(v((X1-X0)/2,(Y1-Y0)/2,Z1/2)) + .01f;
  float R = ART=='t' ? .06f : ART=='h' ? .02f : .10f + Z1*.42f;            /* Rand für den Schatten (fällt nach +x, −y) */
  float cx = .8660254f; float l = ((X0-.08f)-(Y1+.08f))*cx, r = ((X1+R)-(Y0-R))*cx, o = mn((X0+Y0)*.5f - Z1, (X0+Y0-R)*.5f), u = (X1+Y1+.25f)*.5f;
  int W = ceilf((r-l)*U)+2, H = ceilf((u-o)*U)+2; float ox = -l*U+1, oy = -o*U+1;
  float *bild = calloc(W*H*4, 4); V rd = norm(v(-1,-1,-1)); int ls = spp > 48 ? 48 : spp;
  for(int y = 0; y < H; y++) for(int x = 0; x < W; x++){ V s = v(0,0,0); float g = 0, e1 = 0, e0 = 0, bod = 0;
    for(int i = 0; i < spp; i++){ float px = (x+zuf()-ox)/U/cx, py = (y+zuf()-oy)/U*2.f; V p0 = v((py+px)/2, (py-px)/2, 0); V os = add(p0, v(4,4,4)); float t; int m; int k = strahl(os, rd, &t, &m);
      if(k == 1){ V L = treffer(add(os, mul(rd, t)), rd, m, 3); float h = mx(L.x, mx(L.y, L.z)); if(h > 6) L = mul(L, 6/h); s = add(s, L); g += 1; }
      else { bod += 1; V nn = v(0,0,1), q = v(p0.x,p0.y,.002f); V li = sonne(); float c = li.z*1.5f; e0 += c; if(strahl(q, li, &t, &m) != 1) e1 += c; V d = kosinus(nn); float hh = himmel(d).y; e0 += hh; if(strahl(q, d, &t, &m) != 1) e1 += hh; } }
    (void)ls; float ca = g/spp, sa = bod > 0 && ART != 'h' ? cl(1 - e1/mx(e0,1e-6f), 0, 1) * .86f : 0; if(sa < .02f) sa = 0;
    float fo = bod/spp*sa; float *z = bild + (y*W+x)*4; float al = ca + fo;
    if(g > 0){ z[0] = ton(s.x/g)*ca; z[1] = ton(s.y/g)*ca; z[2] = ton(s.z/g)*ca; } z[3] = al; if(al > 0) for(int c = 0; c < 3; c++) z[c] /= al; }
  FILE *f = fopen(a[8], "wb"); for(int i = 0; i < W*H*4; i++) fputc((int)(cl(bild[i],0,1)*255.f+.5f), f); fclose(f);
  printf("%d %d %.3f %.3f\n", W, H, ox, oy); return 0; }
