/** Superficie de cada mundo, en GLSL. Solo la usa scripts/hornear.mjs: compilar esto en Direct3D tarda más de 25 s. */
export const RUIDO = /* glsl */ `
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float h1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float gn(vec3 p){
  vec3 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(h3(i+o)*2.-1., f-o)
  return mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),
             mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z);
}
float fbm(vec3 p, int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*gn(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return s; }
float cresta(vec3 p, int n){ float a=.5,s=0.,w=1.; for(int i=0;i<n;i++){ float v=1.-abs(gn(p))*2.; v*=v; s+=a*v*w; w=clamp(v*1.4,0.,1.); p=p*2.07+vec3(5.3,11.7,2.9); a*=.5; } return s; }
/** x: distancia al borde de la celda, y: identidad de la celda */
vec2 celdas(vec3 p){
  vec3 i=floor(p), f=fract(p); float d1=9.,d2=9.,id=0.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 o=vec3(x,y,z), c=o+h3(i+o)*.9-f; float d=dot(c,c);
    if(d<d1){ d2=d1; d1=d; id=h1(i+o); } else if(d<d2) d2=d;
  }
  return vec2(sqrt(d2)-sqrt(d1), id);
}
float crateres(vec3 p, float dens){
  vec3 i=floor(p), f=fract(p); float s=0.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 o=vec3(x,y,z), q=i+o; vec3 r=h3(q); if(h1(q+7.7)>dens) continue;
    float R=.16+.3*r.x*r.x, d=length(o+r-f)/R;
    s+= (d<1. ? (d*d-1.)*.9 : 0.)*R + exp(-pow((d-1.05)*5.,2.))*.42*R;
  }
  return s;
}
`;

/** Cada mundo define altura() y color(). Se hornea una vez a textura; por cuadro solo se lee. */
const MUNDOS = {
  brasa: `
    float placas(vec3 p){ vec3 q=p+.35*vec3(fbm(p*2.,4),fbm(p*2.+9.,4),fbm(p*2.+21.,4)); return min(celdas(q*2.6).x, celdas(q*6.5+4.).x*1.9+.03); }
    float altura(vec3 p){ return smoothstep(0.,.22,placas(p))*.5+fbm(p*9.,6)*.45+cresta(p*4.,4)*.25; }
    vec4 pinta(vec3 p,float h,out float nube){
      float g=placas(p), frio=smoothstep(-.5,.7,fbm(p*1.3+3.,4)*1.8+.12);
      float lava=(1.-smoothstep(.0,.085,g))*mix(1.,.1,frio);
      lava+=smoothstep(.16,.42,fbm(p*1.7+40.,5))*.75*(1.-smoothstep(.0,.55,g));
      vec3 c=mix(vec3(.15,.08,.07),vec3(.50,.35,.30),smoothstep(.2,1.,h)); c=mix(c,vec3(.66,.50,.43),smoothstep(.25,.5,fbm(p*3.3,5))*.6);
      nube=smoothstep(.05,.5,fbm(p*2.2+fbm(p*3.,3)*1.4,5))*.35;
      return vec4(c,clamp(lava,0.,1.)); }`,
  salina: `
    float baja(vec3 p){ return smoothstep(-.02,-.16,fbm(p*1.35+vec3(3.,8.,1.),6)+.02*gn(p*30.)); }
    vec3 tuerce(vec3 p){ return p+.09*vec3(fbm(p*4.,4),fbm(p*4.+7.,4),fbm(p*4.+13.,4)); }
    float bordes(vec3 q){ return (1.-smoothstep(0.,.085,celdas(q*4.6).x))+(1.-smoothstep(0.,.10,celdas(q*13.).x))*.5+(1.-smoothstep(0.,.13,celdas(q*34.).x))*.22; }
    float altura(vec3 p){ float b=baja(p); return (1.-b)*(.35+bordes(tuerce(p))*.13+fbm(p*7.,6)*.20)+crateres(p*3.1,.2)*.45*(1.-b); }
    vec4 pinta(vec3 p,float h,out float nube){
      float b=baja(p), or=b*(1.-b)*4.; vec3 q=tuerce(p); vec2 ce=celdas(q*4.6), ce2=celdas(q*13.);
      vec3 c=mix(vec3(.83,.75,.71),vec3(.94,.90,.87),ce.y*.7+ce2.y*.3); c=mix(c,vec3(.89,.71,.67),smoothstep(-.05,.4,fbm(p*2.2+20.,5))*.75);
      c=mix(c,vec3(1.,.985,.97),clamp(bordes(q)*.75,0.,1.)); c*=1.-.16*smoothstep(.085,.13,ce.x)*(1.-smoothstep(.13,.3,ce.x));
      vec3 agua=mix(vec3(.93,.66,.64),vec3(.72,.31,.38),smoothstep(.55,1.,b)*.8+fbm(p*6.,4)*.5);
      c=mix(c,agua,smoothstep(.35,.75,b)*(1.-.35*(1.-smoothstep(0.,.06,ce2.x)))); c=mix(c,vec3(1.,.98,.96),or*.55);
      nube=0.; return vec4(c,smoothstep(.45,.8,b)); }`,
  marea: `
    float tierra(vec3 p){ vec3 q=p+.25*vec3(fbm(p*2.,4),fbm(p*2.+5.,4),fbm(p*2.+11.,4)); return cresta(q*1.55+vec3(2.,7.,4.),7)*.62+fbm(q*3.,5)*.55+.10*gn(p*1.3+vec3(6.,1.,3.))-.575; }
    float altura(vec3 p){ return max(tierra(p),0.)*3.+.010*fbm(p*40.,3); }
    vec4 pinta(vec3 p,float h,out float nube){
      float t=tierra(p); float mar=1.-smoothstep(-.004,.006,t);
      vec3 fondo=mix(vec3(.02,.17,.25),vec3(.05,.37,.43),smoothstep(-.6,-.1,t)+.5*fbm(p*3.,5)); fondo=mix(fondo,vec3(.30,.76,.70),smoothstep(-.12,-.0,t));
      vec3 suelo=mix(vec3(.86,.79,.60),vec3(.24,.40,.24),smoothstep(.005,.04,t)); suelo=mix(suelo,vec3(.46,.43,.36),smoothstep(.09,.2,t));
      vec3 c=mix(suelo,fondo,mar); float polo=smoothstep(.90,.95,abs(p.y)+fbm(p*5.,5)*.16); c=mix(c,vec3(.92,.98,.97),polo);
      vec3 w=p*vec3(1.,2.3,1.); w+=.75*vec3(fbm(p*2.1,5),fbm(p*2.1+31.,4),fbm(p*2.1+57.,5));
      nube=smoothstep(.0,.30,fbm(w*2.3,7)+.30*fbm(p*1.2+80.,3)-.02); return vec4(c,mar*(1.-polo)); }`,
  herrumbre: `
    float canon(vec3 p){ vec3 q=p+.16*vec3(fbm(p*3.,6),fbm(p*3.+7.,6),fbm(p*3.+15.,6)); float d=abs(dot(q,normalize(vec3(.28,1.,.12)))+.13); float largo=smoothstep(.15,.5,dot(p,normalize(vec3(-.15,-.1,1.))));
      float a=1.-smoothstep(.012,.05,d); float ramas=smoothstep(.72,.95,cresta(q*4.5,4))*(1.-smoothstep(.04,.24,d))*.7; return max(a,ramas)*largo; }
    float altura(vec3 p){ float duna=sin((p.x*3.+p.y*9.+fbm(p*5.,4)*5.)*17.)*.5+.5; return fbm(p*3.2,7)*.9+crateres(p*4.2,.32)*.8+crateres(p*10.,.3)*.35-canon(p)*.42+duna*.03*smoothstep(.0,.2,fbm(p*2.+14.,3)); }
    vec4 pinta(vec3 p,float h,out float nube){
      vec3 c=mix(vec3(.45,.18,.09),vec3(.86,.48,.25),smoothstep(-.35,.35,fbm(p*3.2,7)*.9+fbm(p*2.,5)*.5)); c=mix(c,vec3(.24,.12,.09),smoothstep(.05,.3,fbm(p*1.5+vec3(30.,2.,5.),6))*.75);
      c=mix(c,vec3(.95,.72,.49),smoothstep(.08,.40,fbm(p*2.3+60.,6))*.65); float k=canon(p); c=mix(c,vec3(.27,.09,.05),k*.72); c+=vec3(.16,.09,.05)*(1.-smoothstep(.0,.35,abs(k-.35)))*step(.01,k)*.7;
      c=mix(c,vec3(.95,.88,.80),smoothstep(.94,.975,p.y+fbm(p*7.,5)*.09)); c=mix(c,vec3(.93,.84,.76),smoothstep(.965,.985,-p.y+fbm(p*7.,5)*.08));
      nube=smoothstep(.12,.55,fbm(p*vec3(1.6,3.4,1.6)+fbm(p*2.,4)*1.2,6))*.55; return vec4(c,0.); }`,
  coloso: `
    float altura(vec3 p){ return 0.; }
    vec3 gira(vec3 p,vec3 o,float ap,float k,float f){ vec3 d=p-o; float r=length(d*vec3(1.,ap,1.)), a=f*exp(-r*r*k); return p*cos(a)+cross(o,p)*sin(a)+o*dot(o,p)*(1.-cos(a)); }
    vec4 pinta(vec3 p,float h,out float nube){
      vec3 ov=normalize(vec3(-.35,-.33,.88)); float r=length((p-ov)*vec3(1.,1.75,1.)); vec3 q=gira(p,ov,1.75,26.,6.);
      for(int i=0;i<9;i++){ float a=float(i)*.72+.4; q=gira(q,normalize(vec3(sin(a)*.86,.44+.03*sin(a*3.),cos(a)*.86)),1.4,210.,3.4); }
      vec3 w=q*vec3(2.4,7.,2.4); w+=.9*vec3(fbm(w,4),fbm(w+9.,4),fbm(w+18.,4)); float turb=fbm(w,6); float fino=fbm(q*vec3(4.,34.,4.)+turb*4.2,7);
      float zona=1.-smoothstep(.55,.95,abs(q.y)); float yy=q.y+turb*.075*zona+fino*.022; float b=sin(yy*21.+sin(yy*6.)*2.1)*.5+.5; float b2=sin(yy*53.+2.+turb*2.)*.5+.5;
      vec3 c=mix(vec3(.38,.42,.22),vec3(.95,.92,.73),smoothstep(.12,.88,b)); c=mix(c,vec3(.72,.66,.37),smoothstep(.45,1.,b2)*.5); c=mix(c,vec3(.56,.31,.16),smoothstep(.66,1.,1.-b)*smoothstep(-.25,.25,fino+turb*.6)*.8);
      c+=fino*.34; c=mix(c,vec3(.33,.40,.27),smoothstep(.60,.98,abs(p.y)+turb*.1)*.75);
      c=mix(c,mix(vec3(.74,.36,.17),vec3(.96,.82,.60),smoothstep(-.2,.22,fbm(q*vec3(7.,16.,7.),5)+sin(r*58.)*.10)),smoothstep(.27,.18,r)*.88); c=mix(c,vec3(.97,.95,.82),smoothstep(.05,.0,abs(r-.255))*.55);
      nube=0.; return vec4(c,0.); }`,
  escarcha: `
    float rectas(vec3 p,float s,float ancho,int n){ vec3 q=p+.035*vec3(fbm(p*2.6,5),fbm(p*2.6+8.,5),fbm(p*2.6+15.,5)); float m=0.;
      for(int i=0;i<n;i++){ vec3 k=vec3(float(i)*1.7+s,s*3.1,float(i)*.9); vec3 e=normalize(h3(k)-.5); float d=abs(dot(q,e)-(h1(k+2.)-.5)*1.3), w=ancho*(.35+h1(k+5.));
        m=max(m,(1.-smoothstep(w*.3,w,d))*smoothstep(-.12,.10,gn(p*1.25+k))*(.45+.55*h1(k+9.))); } return m; }
    float altura(vec3 p){ return fbm(p*6.,7)*.42+crateres(p*3.3,.42)*.9+crateres(p*8.5,.4)*.45+rectas(p,1.,.024,13)*.16-rectas(p,1.,.007,13)*.25; }
    vec4 pinta(vec3 p,float h,out float nube){
      vec3 c=mix(vec3(.62,.69,.81),vec3(.96,.98,1.),smoothstep(-.35,.35,fbm(p*6.,6)*.5+fbm(p*2.,5)*.9)); c=mix(c,vec3(.47,.55,.73),smoothstep(.0,.35,fbm(p*1.4+12.,6))*.7);
      float cr=crateres(p*3.3,.42); c+=clamp(cr,-.1,.12)*1.1;
      float g=max(rectas(p,1.,.026,13),rectas(p,4.,.012,18)*.6); c=mix(c,vec3(.47,.27,.28),g*.82); nube=0.; return vec4(c,0.); }`,
};

/** Relieve menudo: solo existe en el cinturón del sobrevuelo, donde la cámara pasa cerca. */
const GRANO = {
  brasa: `return smoothstep(0.,.16,celdas(p*40.+fbm(p*20.,3)).x)*.055+fbm(p*120.,4)*.05;`,
  salina: `vec3 q=tuerce(p); return ((1.-smoothstep(0.,.13,celdas(q*92.).x))*.03+fbm(p*170.,4)*.02)*(1.-baja(p)*.8);`,
  marea: `float t=tierra(p); return t>0.?fbm(p*110.,5)*.07:fbm(p*vec3(70.,120.,70.)+fbm(p*18.,3)*3.,5)*.022;`,
  herrumbre: `return sin((dot(p,vec3(.45,.8,.3))+fbm(p*13.,3)*.055)*330.)*.0055*smoothstep(-.1,.2,fbm(p*5.+3.,3))+crateres(p*26.,.3)*.12+crateres(p*70.,.25)*.045+fbm(p*120.,4)*.035;`,
  coloso: `vec3 w=p+.05*vec3(fbm(p*6.,4),fbm(p*6.+4.,4),fbm(p*6.+9.,4)); return fbm(w*vec3(9.,34.,9.),7)*.075;`,
  escarcha: `return crateres(p*24.,.4)*.15+crateres(p*64.,.35)*.055+fbm(p*130.,4)*.035;`,
};
/** Cinturón del sobrevuelo: la vuelta completa, entre estas dos latitudes. */
export const TRAMO = { sur: -42, norte: 48 };

export const fragHorno = (id, franja = false) => `#version 300 es
precision highp float;
layout(location=0) out highp vec4 gColor;
layout(location=1) out highp vec4 gNormal;
in vec2 vUv;
uniform float uPaso;
${RUIDO}
${MUNDOS[id]}
${!franja ? '#define ALTURA altura' : `float grano(vec3 p){ ${GRANO[id]} }
float altF(vec3 p){ return altura(p)+grano(p); }
#define ALTURA altF`}
vec3 esfera(vec2 uv){ float f=uv.x*6.28318530718, t=(1.-uv.y)*3.14159265359; return vec3(-cos(f)*sin(t),cos(t),sin(f)*sin(t)); }
void main(){
  vec3 p=esfera(${franja ? `vec2(vUv.x,(mix(${TRAMO.sur}.,${TRAMO.norte}.,vUv.y)+90.)/180.)` : 'vUv'}); float h=ALTURA(p);
  vec3 t=normalize(abs(p.y)>.99?cross(p,vec3(1,0,0)):cross(p,vec3(0,1,0))), b=cross(p,t);
  float hx=ALTURA(normalize(p+t*uPaso)), hy=ALTURA(normalize(p+b*uPaso));
  vec3 n=normalize(p-(t*(hx-h)+b*(hy-h))/uPaso*.085);
  float nube; vec4 c=pinta(p,${franja ? 'altura(p)' : 'h'},nube);${!franja ? '' : ` c.rgb*=1.+clamp((grano(p)-${id === 'brasa' ? '.045' : '.0'})*${{ salina: '5.', coloso: '4.', marea: '6.' }[id] ?? '9.'},-.38,.34);`}
  gColor=vec4(clamp(c.rgb,0.,1.),nube);
  gNormal=vec4(n*.5+.5,c.a);
}`;


/** Altura con relieve menudo, en 16 bits repartidos en dos canales: de −2 a 2. */
export const fragAltura = (id) => `#version 300 es
precision highp float;
layout(location=0) out highp vec4 gColor;
in vec2 vUv;
${RUIDO}
${MUNDOS[id].split('vec4 pinta')[0]}
float grano(vec3 p){ ${GRANO[id]} }
vec3 esfera(vec2 uv){ float f=uv.x*6.28318530718, t=(1.-uv.y)*3.14159265359; return vec3(-cos(f)*sin(t),cos(t),sin(f)*sin(t)); }
void main(){ vec3 p=esfera(vUv); float h=clamp((altura(p)+grano(p)+2.)/4.,0.,1.)*65535.; float a=floor(h/256.); gColor=vec4(a/255.,(floor(h)-a*256.)/255.,0.,1.); }`;
