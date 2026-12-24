/** Los shaders escriben color sRGB directo: así los tonos coinciden con el CSS. */

export const VERT_PLANETA = /* glsl */ `
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vO;
void main(){ vUv=uv; vO=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*position); gl_Position=projectionMatrix*viewMatrix*w; }`;

/** El terreno es geometría: la malla sube y baja con el mapa de alturas, y se recorta contra el cielo. */
export const VERT_RELIEVE = /* glsl */ `
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vO; uniform sampler2D uAltura; uniform vec2 uRelieve; uniform float uNivel;
void main(){ vUv=uv; vO=normalize(position); vec4 w=modelMatrix*vec4(vO*(1.+uRelieve.x+uRelieve.y*textureLod(uAltura,uv,uNivel).r),1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*vO); gl_Position=projectionMatrix*viewMatrix*w; }`;

/** Trama compartida del holograma: líneas de barrido fijas en pantalla más retícula de coordenadas. */
const HOLO = /* glsl */ `
float trama(vec2 uv,vec2 px,float nv){
  float barr=smoothstep(.35,.9,sin(px.y*1.35-uTiempo*5.)*.5+.5);
  vec2 g=vec2(uv.x*24.,uv.y*12.); vec2 d=abs(fract(g-.5)-.5)/fwidth(g); float ret=1.-min(min(d.x,d.y),1.);
  return pow(1.-nv,2.2)*.95+barr*.13+ret*.42;
}`;

export const FRAG_PLANETA = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vO;
uniform sampler2D uColor, uNormal, uAux; uniform vec3 uSol, uAire, uCielo, uHolo; uniform float uTiempo, uBarrido, uNube, uLava, uAgua, uAmbiente, uAnillo, uListo, uLuz;
uniform mat3 uGiro; uniform vec3 uCentro; uniform float uRadio;
uniform sampler2D uFranjaC, uFranjaN, uFranjaA; uniform float uFranja; uniform sampler2D uAltura; uniform vec2 uRelieve; uniform float uRebote, uGas;
${HOLO}
void main(){
  vec3 V=normalize(cameraPosition-vP), G=normalize(vN); float nv=max(dot(G,V),0.);
  float corte=vO.y+.03*sin(vUv.x*75.+uTiempo*3.)*smoothstep(0.,.02,uBarrido);
  float lim=1.08-uBarrido*2.16;
  if(corte>lim){ float a=trama(vUv,gl_FragCoord.xy/uListo,nv); a+=smoothstep(.05,0.,corte-lim)*.9; gl_FragColor=vec4(uHolo,clamp(a,0.,1.)*uLuz); return; }
  vec3 c=texture2D(uColor,vUv).rgb; vec4 n4=vec4(texture2D(uNormal,vUv).rgb,texture2D(uAux,vUv).g);
  if(uFranja>0.){ // cinturón del sobrevuelo, de 42 S a 48 N: más detalle; los bordes se funden con el mapa general
    vec2 q=vec2(vUv.x,vUv.y*2.-.533333); float m=uFranja*smoothstep(0.,.1,min(q.y,1.-q.y));
    if(m>0.){ c=mix(c,texture2D(uFranjaC,q).rgb,m); n4=mix(n4,vec4(texture2D(uFranjaN,q).rgb,texture2D(uFranjaA,q).g),m); }
  }
  vec3 N=normalize(uGiro*(n4.xyz*2.-1.)); vec3 L=normalize(uSol);
  if(uGas>0.) N=normalize(mix(N,G,.45+.55*pow(1.-nv,2.))); // en el gas no hay laderas: el relieve de las nubes es suave y hacia el borde se pierde
  float gl=dot(G,L), dia=smoothstep(-.12,.32,gl), hueco=1., tapa=0.;
  // Dirección de la luz sobre el mapa: cuánto se corre la textura por cada radio que avanza el rayo.
  vec3 o=normalize(vO), Lo=L*uGiro; float st=max(length(o.xz),.05); vec3 E=vec3(o.z,0.,-o.x)/st; vec2 haciaL=vec2(dot(Lo,E)/(6.2831853*st),dot(Lo,cross(o,E))/3.14159265); float sube=dot(Lo,o);
  if(uRelieve.y>0.){
    float h=textureLod(uAltura,vUv,0.).r;
    // Lo hundido recibe menos cielo; lo que sobresale, más.
    hueco=clamp(1.+(h-textureLod(uAltura,vUv,4.).r)*1.5+(h-textureLod(uAltura,vUv,6.).r)*.9,.45,1.25);
    // Sombra del relieve: se camina hacia la estrella y se mira si algo tapa la luz.
    if(gl>-.1){ float largo=min(uRelieve.y/max(sube,.12),.2);
      for(int k=1;k<=11;k++){ float q=float(k)/11.; float s=largo*q*sqrt(q); float rayo=h*uRelieve.y+s*sube+.5*s*s*(1.-sube*sube); tapa=max(tapa,(textureLod(uAltura,vUv+haciaL*s,1.+q*1.5).r*uRelieve.y-rayo)/(s*.10+.0016)); }
      tapa=clamp(tapa,0.,1.); }
  } float dif=max(dot(N,L),0.)*smoothstep(-.06,.1,gl)*(1.-mix(.86,.6,uRebote)*tapa); c*=mix(1.,hueco,.55*(1.-uRebote*.6));
  float nub=0.;
  if(uNube>0.){ // Las nubes van en una capa por encima del suelo: se corren respecto del terreno y le echan sombra.
    vec3 ojo=(cameraPosition-uCentro)/uRadio; float b=dot(ojo,-V), k=b*b-dot(ojo,ojo)+1.05; vec3 cn=normalize((ojo-V*(-b-sqrt(max(k,0.))))*uGiro);
    vec2 corre=vec2(uTiempo*.0011,0.), u=vec2(atan(cn.z,-cn.x)/6.2831853,asin(clamp(cn.y,-1.,1.))/3.14159265+.5)+corre;
    nub=textureGrad(uAux,u,dFdx(vUv),dFdy(vUv)).r*uNube; float som=texture2D(uAux,vUv+haciaL*(.025/max(sube,.22))+corre).r*uNube; dif*=1.-som*.5; }
  if(uAnillo>0.){ float t=-(vP.y-uCentro.y)/ (abs(L.y)<.001?.001:L.y); vec3 q=vP+L*t-uCentro; float r=length(q)/uRadio; if(t>0.) dif*=1.-.62*smoothstep(1.35,1.42,r)*(1.-smoothstep(2.2,2.3,r))*(1.-.8*smoothstep(.03,0.,abs(r-1.93))); }
  // En sal y hielo la luz rebota: las sombras se aclaran, toman el color del cielo y las crestas no se queman.
  vec3 col=c*(dif*mix(1.18,.74,uRebote)+uAmbiente*hueco*mix(vec3(1.),uCielo*1.8,.55)+uRebote*.42*dia*hueco*mix(vec3(1.),uAire,.55));
  if(uAgua>0.){ vec3 H=normalize(L+V); float e=pow(max(dot(N,H),0.),90.)*.75+pow(max(dot(N,H),0.),14.)*.16; col+=e*n4.a*uAgua*dia*(1.-nub)*vec3(1.,.95,.85); }
  float dn=max(gl,0.)*smoothstep(-.06,.1,gl); col=mix(col,(uLava>0.?vec3(.45,.33,.30):uAgua>0.?vec3(1.):c*.35+vec3(.62,.50,.38))*(dn*1.12+uAmbiente*.8),nub*.94);
  if(uLava>0.){ float k=n4.a*(.82+.18*sin(uTiempo*.7+vO.x*9.+vO.y*7.)); vec3 f=mix(vec3(.75,.10,.03),vec3(1.,.72,.30),smoothstep(.45,1.,k)); col=mix(col,f,k*uLava*(1.-nub*.7)); }
  if(uGas>0.){ col*=.8; col=mix(col,vec3(dot(col,vec3(.3,.6,.1))),-.12); col=col/(1.+.34*max(col-.42,0.)*2.2); col=mix(col,uAire*(dia*.62+.03),.62*pow(1.-nv,2.4)); } // las bandas claras no se queman, y el borde es bruma
  col+=uAire*pow(1.-nv,3.2)*(dia*.85+.04)*(1.-uRebote*.62)*(1.-uGas*.7);
  gl_FragColor=vec4(col,uLuz);
}`;

/** Capas internas: solo existen donde el barrido ya convirtió la superficie en holograma. */
export const FRAG_CAPA = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vO;
uniform vec3 uHolo; uniform float uTiempo,uBarrido,uEscala,uLleno,uLuz;
void main(){ if(uBarrido<.01||vO.y*uEscala<1.08-uBarrido*2.16) discard; float nv=abs(dot(normalize(vN),normalize(cameraPosition-vP)));
  float lin=smoothstep(.5,1.,sin(vUv.y*90.+uTiempo*.8)*.5+.5); gl_FragColor=vec4(uHolo,(pow(1.-nv,1.6)*.8+lin*.16+uLleno*(.35+.25*nv))*uLuz); }`;

/** Halo: usa la distancia real entre la línea de visión y el centro. */
export const FRAG_AIRE = /* glsl */ `
precision highp float;
varying vec3 vP; uniform vec3 uCentro,uSol,uAire; uniform float uRadio,uGrosor,uFuerza,uBorde;
void main(){ vec3 d=normalize(vP-cameraPosition), o=uCentro-cameraPosition; float t=dot(o,d); vec3 c=cameraPosition+d*t-uCentro; float b=length(c)/uRadio;
  float x=clamp((b-1.)/(uGrosor-1.),0.,1.); float a=pow(1.-x,3.4)*smoothstep(-.35,.55,dot(normalize(c),normalize(uSol))); gl_FragColor=vec4(uAire,a*uFuerza*step(uBorde,b)); }`;

export const FRAG_ANILLO = /* glsl */ `
precision highp float;
varying vec3 vP; varying vec2 vUv; uniform vec3 uCentro,uSol; uniform float uRadio,uLuz;
float h(float n){ return fract(sin(n*127.1)*43758.5453); }
float n1(float x){ float i=floor(x),f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f))-.5; }
void main(){ vec3 q=vP-uCentro; float r=length(q.xz)/uRadio; float k=(r-1.35)/.95; if(k<0.||k>1.) discard;
  float a=.55+.5*n1(r*26.)+.35*n1(r*90.+40.); a*=smoothstep(0.,.05,k)*smoothstep(1.,.93,k); a*=1.-.92*smoothstep(.022,.008,abs(r-1.93)); a*=mix(.35,1.,smoothstep(.12,.3,k));
  vec3 L=normalize(uSol); float t=dot(q,-L); float s=length(q+L*t); float som=t>0.?smoothstep(uRadio*.96,uRadio*1.03,s):1.;
  gl_FragColor=vec4(mix(vec3(.70,.68,.50),vec3(.96,.95,.82),clamp(n1(r*14.+9.)+.5,0.,1.))*mix(.16,1.,som),clamp(a,0.,1.)*.92*uLuz); }`;

export const FRAG_ESTRELLA = /* glsl */ `
precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vO; varying vec2 vUv; uniform float uTiempo,uLuz;
void main(){ float nv=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.); float g=sin(vO.x*13.+uTiempo*.21+sin(vO.y*9.-uTiempo*.17)*2.)*sin(vO.y*15.+vO.z*11.+uTiempo*.13)*.12; vec3 c=mix(vec3(1.,.70,.32),vec3(1.,.95,.80),smoothstep(0.,.75,nv)+g*.55); gl_FragColor=vec4(c,uLuz); }`;
