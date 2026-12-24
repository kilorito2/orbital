/** Los shaders de los momentos. Escriben color sRGB directo, igual que glsl.ts. El relieve se marcha: no hay imágenes. */

export const COMUN = /* glsl */ `
precision highp float; precision highp sampler3D;
varying vec2 vQ; uniform sampler2D uAzar,uPrevia; uniform sampler3D uRuido; uniform vec3 uOjo,uVelo; uniform vec4 uX; uniform vec2 uBloque; uniform float uPen,uP,uTiempo,uCabeceo,uLado,uAspecto,uGrano,uHayPrevia;
const mat2 G=mat2(.8,.6,-.6,.8);
// Ruido suave de verdad: los cuatro vecinos vienen en un solo texel y se mezclan con una curva de quinto grado.
float ru(vec2 x){ vec2 i=floor(x),f=x-i; f=f*f*f*(f*(f*6.-15.)+10.); vec4 v=texelFetch(uAzar,ivec2(i)&255,0); return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y); }
float f2(vec2 p){ return ru(p)*.66+ru(G*p*2.03+5.1)*.34; }
float f3(vec2 p){ return ru(p)*.57+ru(G*p*2.03+5.1)*.285+ru(p*4.1+9.7)*.145; }
float f5(vec2 p){ return f3(p)*.88+ru(G*p*8.3+3.)*.08+ru(p*16.7+1.)*.04; }
float grano(){ return fract(uGrano+52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
vec3 rayo(vec2 q){ float s=sin(uCabeceo),c=cos(uCabeceo),t=sin(uLado),u=cos(uLado); vec3 r=normalize(vec3(q.x*uAspecto,q.y,-1.35)); r=vec3(r.x,r.y*c+r.z*s,r.z*c-r.y*s); return vec3(r.x*u-r.z*t,r.y,r.z*u+r.x*t); }
vec3 rayo(){ return rayo(vQ); }
// Lo muy claro se comprime en vez de cortarse: así la arena y el hielo no pierden el dibujo.
vec3 sua(vec3 c){ float m=max(max(c.r,c.g),max(c.b,.001)),k=m>.86?.86+.14*(1.-exp(-(m-.86)/.16)):m; return mix(min(c,1.),c*k/m,.8); }
vec3 TINTE=vec3(1.); // cuánto apaga la penumbra cada color
// Luz que se quiebra en el agua: hilos que se juntan y se separan.
float quiebre(vec2 p,float w){ vec2 i=p; float c=0.; for(int n=0;n<4;n++){ float t=w*(1.-.28*float(n)); i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)*140.),p.y/(cos(i.y+t)*140.))+1e-4); } return c; }
/** Donde va el texto la escena se apaga hacia el color del mundo. El grano final evita escalones en los degradés. \`vol\` dice cuánto hay de volumen, que se alisa al fundir. */
void sale(vec3 c,float vol){
  float a=smoothstep(.75,-.9,vQ.x)*.62; a=max(a,max(smoothstep(-.35,-1.,vQ.y)*.66,smoothstep(.70,.95,vQ.y)*.6)); if(uAspecto<1.) a=max(a,.56*smoothstep(-.15,.35,vQ.y));
  gl_FragColor=vec4(mix(clamp(c,0.,1.),uVelo,min(vec3(a*uPen)*TINTE,vec3(.86)))+(grano()-.5)/200.,1.-vol);
}
void sale(vec3 c){ sale(sua(c),0.); }`;

/**
 * Marcha sobre un terreno: \`mapa\` da la altura. Devuelve la distancia, o -1 si el rayo se va al cielo.
 * Con PREVIA hace lo mismo para un bloque entero de píxeles y se detiene antes de tocar nada:
 * después cada píxel arranca desde ahí, y casi todos los pasos ya están dados.
 */
const MARCHA = (pasos: number, lejos: number, paso = 0.5) => /* glsl */ `
#ifdef PREVIA
void main(){
  vec3 r=rayo((vQ*.5+.5)*uBloque*2.-1.),o=uOjo; pie(o); float t=.05,a=.05;
  for(int i=0;i<${pasos};i++){ vec3 p=o+r*t; float d=p.y-mapa(p.xz); if(d<.036*t) break; a=t; t+=max((d-.02*t)*${paso.toFixed(2)},.008*t); if(t>${lejos}.||(r.y>.03&&p.y>18.)){ a=t; break; } }
  gl_FragColor=vec4(a);
}
#else
float marcha(vec3 o,vec3 r){
  float t=uHayPrevia>.5?max(.05,texelFetch(uPrevia,ivec2(gl_FragCoord.xy)/8,0).r*.985):.05, a=t*.96;
  for(int i=0;i<${pasos};i++){ vec3 p=o+r*t; float d=p.y-mapa(p.xz); if(d<.0007*t){ // se afina el choque entre los dos últimos pasos
      for(int k=0;k<5;k++){ float m=.5*(a+t); vec3 q=o+r*m; if(q.y<mapa(q.xz)) t=m; else a=m; } return t; }
    a=t; t+=max(d*${paso.toFixed(2)},.0055*t); if(t>${lejos}.||(r.y>0.&&p.y>18.)) return -1.; }
  return t<${lejos}.&&r.y<.02?t:-1.; // un rayo rasante gasta todos los pasos sin tocar: es suelo, no cielo
}
#endif`;

/** Placas de roca sobre magma. El sol solo sube porque la cámara avanza. */
export const BRASA = /* glsl */ `
void pie(inout vec3 o){}
float suelo(vec2 p){ float a=f3(p*.2); vec2 q=p*.42+a*1.7; float g=abs(ru(q)-.5),g2=abs(ru(G*q*2.2+7.)-.5); return smoothstep(0.,.085,g)*.40+smoothstep(0.,.10,g2)*.13+a*1.15-.6; }
float mapa(vec2 p){ return max(suelo(p)+ru(p*2.7)*.07,uX.y); }
// Relieve menudo: se ve en la luz, no en la silueta.
float fino(vec2 p){ return ru(p*2.7)*.07+f3(p*7.)*.030+abs(ru(p*5.3+2.)-.5)*.035+ru(p*31.)*.006; }
${MARCHA(84, 70, 0.55)}
#ifndef PREVIA
vec3 cielo(vec3 r,vec3 L,float disco){
  float s=max(dot(r,L),0.),dia=smoothstep(-.10,.14,uX.x),h=max(r.y,0.);
  vec3 c=mix(vec3(.55,.17,.05),vec3(.98,.50,.17),dia)*exp(-h*mix(9.,4.2,dia))*(.25+.95*pow(s,2.5)*mix(.55,1.,dia))+vec3(.085,.022,.018)*(1.+dia);
  float n=f5(vec2(r.x,r.z)/(h+.12)*1.3+vec2(0.,uX.z*2.)); c=mix(c,c*.45+vec3(.30,.09,.03)*pow(s,3.),smoothstep(.45,.75,n)*smoothstep(.02,.25,h)*.8);
  c+=vec3(1.,.62,.26)*pow(s,60.)*.55*disco; return mix(c,vec3(1.,.93,.74),smoothstep(.99752,.99775,s)*disco);
}
void main(){
  vec3 r=rayo(),o=uOjo,L=normalize(vec3(.42,tan(uX.x)*1.08,-1.)); float t=marcha(o,r); vec3 c;
  if(t>0.){
    vec3 p=o+r*t; float s=suelo(p.xz),dia=smoothstep(-.02,.12,uX.x),e=.012+.0016*t,cerca=1./(1.+t*t*.006); vec2 E=vec2(e,0.);
    #define alt(q) max(suelo(q)+fino(q)*mix(.4,1.05,cerca),uX.y)
    vec3 N=normalize(vec3(alt(p.xz-E)-alt(p.xz+E),2.*e,alt(p.xz-E.yx)-alt(p.xz+E.yx)));
    float d=f3(p.xz*4.7),alto=s+ru(p.xz*2.7)*.07-uX.y;
    vec3 roca=mix(vec3(.060,.037,.036),vec3(.165,.095,.080),d)*(.90+.2*ru(p.xz*17.));
    float pulso=.55+.25*sin(uTiempo*.6+p.x*.7+p.z*.4),brasa=exp(-max(alto,0.)*13.);
    c=roca*(vec3(1.15,.80,.72)*(1.-.45*dia)+dia*vec3(5.4,2.9,1.4)*max(dot(N,L),0.)+vec3(1.9,.62,.22)*smoothstep(-.12,.05,uX.x)*pow(1.-max(N.y,0.),2.)*max(dot(N.xz,L.xz),0.))+vec3(1.,.27,.05)*brasa*pulso*(1.-.35*dia);
    c+=roca*vec3(5.2,1.2,.25)*exp(-max(alto,0.)*2.8)*pulso*(1.-.62*dia); // el magma ilumina las paredes de las grietas
    c+=vec3(1.,.42,.14)*pow(max(dot(reflect(r,N),L),0.),9.)*dia*.35;
    if(alto<=.004){ // magma: una costra oscura que se rompe
      vec2 q=p.xz*.75+vec2(uTiempo*.035,uTiempo*.02); float k=f3(q+f2(q*.7)*1.6),v=abs(ru(q*2.1+k*2.)-.5),v2=abs(ru(q*6.3+k*3.)-.5);
      float cal=max(smoothstep(.42,.66,k),max(smoothstep(.09,.0,v),smoothstep(.05,.0,v2)*.55*cerca)); c=mix(vec3(.24,.035,.012)*(.7+.6*f3(q*9.)),mix(vec3(.98,.27,.03),vec3(1.05,.84,.42),smoothstep(.5,1.,cal)),cal);
      c+=vec3(1.,.55,.2)*pow(max(dot(reflect(r,vec3(0.,1.,0.)),L),0.),24.)*dia*.7;
    }
    c=mix(c,cielo(normalize(vec3(r.x,.015,r.z)),L,0.),1.-exp(-t*t*.0011));
  } else c=cielo(r,L,1.);
  TINTE=vec3(.80,1.12,1.16); sale(c);
}
#endif`;

/** Un mar que se seca. El sol barre el cielo: cada pasada son muchos millones de años. */
export const SALINA = /* glsl */ `
void pie(inout vec3 o){}
float suelo(vec2 p){ float l=f3(p*.032+vec2(3.7,8.2)),d=length(p-vec2(1.,-3.)); return pow(smoothstep(.42,.80,l),1.4)*15.*smoothstep(9.,46.,d)*(.8+.35*ru(p*.33))+(f2(p*.15)-.5)*.62+.34*exp(-dot(p+vec2(-2.,7.),p+vec2(-2.,7.))*.0035); }
float mapa(vec2 p){ return max(suelo(p),uX.x); }
${MARCHA(80, 130, 0.6)}
#ifndef PREVIA
// Polígono de sal: distancia a su borde más cercano y hacia dónde queda. Con las dos cosas sale también la inclinación del reborde.
vec3 borde(vec2 x){ vec2 n=floor(x),f=x-n,mr=vec2(0.),mg=vec2(0.); float md=8.;
  for(int k=0;k<9;k++){ vec2 g=vec2(k%3-1,k/3-1),r=g+.12+.76*texelFetch(uAzar,ivec2(n+g)&255,0).xw-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  vec3 s=vec3(8.,0.,0.); for(int k=0;k<9;k++){ vec2 g=vec2(k%3-1,k/3-1); if(g==mg) continue; vec2 r=g+.12+.76*texelFetch(uAzar,ivec2(n+g)&255,0).xw-f,m=normalize(r-mr); float d=dot(.5*(mr+r),m); if(d<s.x) s=vec3(d,m); } return s; }
vec3 cielo(vec3 r,vec3 L){ float h=max(r.y,0.),s=max(dot(r,L),0.); vec3 c=mix(vec3(1.,.885,.84),vec3(.86,.58,.60),smoothstep(0.,.62,h)); float n=f5(r.xz/(h+.2)*.9+uX.y*.35); c=mix(c,vec3(1.,.94,.92),smoothstep(.5,.8,n)*.5*smoothstep(.02,.2,h)); return c+vec3(1.,.85,.72)*(pow(s,30.)*.22+pow(s,700.)*.8); }
// Olas cortas: la pendiente de cuatro trenes de ruido que se cruzan. De lejos se aplana y queda un brillo parejo.
vec2 oleaje(vec2 p,float w,float t){ vec2 g=vec2(0.); float a=1.,l=.55; for(int k=0;k<4;k++){ vec2 q=p*l+vec2(w*(.5+.2*float(k)),-w*.35)*sqrt(l),e=vec2(.18,0.); g+=a*vec2(ru(q+e)-ru(q-e),ru(q+e.yx)-ru(q-e.yx))/(1.+t*t*l*l*.0016); l*=2.15; a*=.72; p=G*p; } return g/(1.+t*.022); }
void main(){
  vec3 r=rayo(),o=uOjo,L=normalize(vec3(cos(uX.y)*.9+.25,.42+.12*sin(uX.y*.5),-.75+sin(uX.y)*.35)); float t=marcha(o,r); vec3 c;
  if(t>0.){
    vec3 p=o+r*t; float s=suelo(p.xz),e=.02+.004*t,cerca=1./(1.+t*t*.0016),seco=smoothstep(.72,1.,uX.z);
    if(s>uX.x+.001){
      vec2 E=vec2(e,0.); vec3 N=normalize(vec3(suelo(p.xz-E)-suelo(p.xz+E),2.*e,suelo(p.xz-E.yx)-suelo(p.xz+E.yx)));
      float lom=smoothstep(.5,2.2,s); vec3 b=borde(p.xz*.52+(f2(p.xz*.5)-.5)*.5); vec2 q=p.xz*9.;
      // El reborde sube hacia la junta y se parte justo en ella.
      float x=b.x+(f3(p.xz*4.)-.5)*.035,reb=smoothstep(.13,.02,x),grieta=smoothstep(.016,.003,x),sube=reb*(1.-reb)*5.5;
      vec2 g=-b.yz*sube*(1.-grieta)+vec2(ru(q+.3)-ru(q-.3),ru(q.yx+.3)-ru(q.yx-.3))*.55+vec2(ru(q*4.1+.4)-ru(q*4.1-.4),ru(q.yx*4.1+.4)-ru(q.yx*4.1-.4))*.35*cerca;
      N=normalize(N+vec3(g.x,0.,g.y)*cerca*mix(.55,.2,lom)); float dif=max(dot(N,L),0.);
      vec3 sal=mix(vec3(.985,.925,.905),vec3(.80,.55,.53),clamp(lom*.8+(f3(p.xz*.4)-.5)*.35,0.,1.)); sal=mix(sal,vec3(1.,.99,.98),reb*.75*(1.-lom)*cerca);
      sal=mix(sal,vec3(.95,.70,.70),smoothstep(.12,.45,b.x)*smoothstep(.45,.62,f2(p.xz*.21+4.))*.55*(1.-lom)); // salmuera que quedó en el fondo de algunos
      c=sal*(vec3(.62,.52,.53)+vec3(.74,.68,.62)*dif)*(1.-grieta*.42*cerca*(1.-lom)); c+=vec3(1.,.95,.9)*pow(max(dot(reflect(r,N),L),0.),40.)*.25*(1.-lom);
      c=mix(c,c*vec3(.94,.62,.64),smoothstep(.40,0.,s-uX.x)*uX.z*.8*(1.-seco)); // la orilla recién descubierta está húmeda
    }else{
      float w=uTiempo*.55,F; vec2 g=oleaje(p.xz,w,t)*mix(.85,.10,smoothstep(.25,.95,uX.z)); vec3 N=normalize(vec3(-g.x,1.,-g.y));
      F=.03+.97*pow(1.-max(dot(-r,N),.10+.25/(1.+t*.08)),5.); float hondo=smoothstep(0.,.9,uX.x-s); vec3 agua=mix(mix(vec3(.66,.62,.63),vec3(.27,.43,.49),hondo),mix(vec3(.95,.66,.66),vec3(.86,.27,.38),hondo),smoothstep(.30,.88,uX.z));
      vec3 R=reflect(r,N); R.y=max(R.y,.02); c=mix(agua*(.74+.36*max(dot(N,L),0.)+g.x*.12),cielo(normalize(R),L),F)+vec3(1.,.93,.88)*pow(max(dot(normalize(R),L),0.),260.)*.8;
    }
    c=mix(c,vec3(1.,.875,.835),1.-exp(-t*t*.00016));
  } else c=cielo(r,L);
  sale(c);
}
#endif`;

/** Mar abierto y una sola ola enorme: \`uX.x\` es dónde está su cresta, \`uX.y\` cuánto mide. */
export const MAREA = /* glsl */ `
float ola(vec2 p){ float z=p.y-uX.x+(ru(p*.022+4.)-.5)*9.; return uX.y*exp(-z*z/(z>0.?58.:210.))*(.86+.28*ru(p*.05+1.7)); }
float chica(vec2 p){ float w=uTiempo; return (ru(p*.13+vec2(w*.10,w*.22))-.5)*1.5-abs(ru(G*p*.34+vec2(-w*.16,w*.30))-.5)*.95-abs(ru(p*.83+vec2(w*.3,w*.42))-.5)*.30; }
float mapa(vec2 p){ return ola(p)+chica(p); }
void pie(inout vec3 o){ o.y+=ola(o.xz)+(ru(o.xz*.13+vec2(uTiempo*.10,uTiempo*.22))-.5)*1.5; }
${MARCHA(84, 150, 0.6)}
#ifndef PREVIA
vec3 cielo(vec3 r,vec3 L){ float h=max(r.y,0.),s=max(dot(r,L),0.); vec3 c=mix(vec3(.50,.72,.68),vec3(.035,.20,.23),smoothstep(-.02,.42,h)); float n=f5(r.xz/(h+.16)*.8+uTiempo*.012); c=mix(c,mix(vec3(.05,.19,.21),vec3(.62,.80,.74),smoothstep(.5,.2,h)*.55),smoothstep(.42,.72,n)*.75*smoothstep(0.,.12,h)); return c+vec3(1.,.90,.68)*(pow(s,14.)*.30+pow(s,220.)*.55); }
// Espuma: una red de hilos que se abre en burbujas. Es fina de cerca y pareja de lejos.
float red(vec2 p){ p+=vec2(ru(p*.9+2.),ru(G*p*.9+6.))*1.5+(ru(p*2.7)-.5)*.5; float a=abs(ru(p)-.5),b=abs(ru(G*p*1.9+3.)-.5),c=abs(ru(p*4.3+8.)-.5); return smoothstep(.16,.0,min(a,b*1.15))*.75+smoothstep(.14,.0,c)*.45; }
void main(){
  vec3 r=rayo(),o=uOjo,L=normalize(vec3(.62,.27,-.74)); pie(o); float t=marcha(o,r); vec3 c;
  if(t>0.){
    vec3 p=o+r*t; float e=.02+.004*t,w=uTiempo; vec2 E=vec2(e,0.); vec3 N=vec3(mapa(p.xz-E)-mapa(p.xz+E),2.*e,mapa(p.xz-E.yx)-mapa(p.xz+E.yx));
    float f=1./(1.+t*.05),cerca=1./(1.+t*t*.004); vec2 q=p.xz*2.3,q2=p.xz*7.1; N=normalize(normalize(N)+vec3(ru(q+w*.9)-ru(q*1.9-w*1.1),0.,ru(q.yx-w*.8)-ru(q*2.3+w))*.32*f+vec3(ru(q2+w*1.6)-ru(q2+.6+w*1.6),0.,ru(q2.yx-w*1.4)-ru(q2.yx+.6-w*1.4))*.34*cerca);
    float O=ola(p.xz)/uX.y,F=.025+.975*pow(1.-max(dot(-r,N),0.),5.),ch=chica(p.xz); vec3 R=reflect(r,N); R.y=abs(R.y)+.01;
    vec3 agua=mix(vec3(.008,.075,.088),vec3(.03,.30,.29),smoothstep(-1.,1.6,ch)*.55); agua+=vec3(.10,.50,.42)*smoothstep(.45,1.,O)*(.35+.65*pow(max(dot(r,L),0.),2.))*(.75+.5*f3(p.xz*.9+w*.2)); // la luz atraviesa el labio de la ola
    c=mix(agua,cielo(R,L),F*.92)+vec3(1.,.93,.75)*pow(max(dot(R,L),0.),180.)*.8;
    float z=p.z-uX.x+(ru(p.xz*.022+4.)-.5)*9.,b=f5(p.xz*vec2(.9,.35)+vec2(0.,w*.25)),hilo=red(p.xz*vec2(1.5,.8)+vec2(0.,w*.3)),masa=smoothstep(.42,.72,b+smoothstep(6.,-1.,abs(z-1.5))*.34-.16)*smoothstep(.55,.95,O);
    float esp=masa*mix(.62,1.,hilo)*smoothstep(-.05,.35,masa+hilo*.6-.25);
    esp=max(esp,smoothstep(.60,.80,f3(p.xz*vec2(1.6,.22)+7.))*smoothstep(.12,.7,O)*step(0.,z)*hilo*.75); // hilos de espuma en la pared
    esp=max(esp,smoothstep(.36,.66,ch+b*.5-.1)*hilo*.75); vec3 blanco=vec3(.80,.92,.88)*(.52+.55*max(dot(N,L),0.)+.10*f3(p.xz*11.)); c=mix(c,blanco,esp*.92);
    c=mix(c,cielo(normalize(vec3(r.x,.03,r.z)),L),1.-exp(-t*t*.00011));
  } else c=cielo(r,L);
  sale(c);
}
#endif`;

/** Dunas y una pared de polvo. \`uX\`: semilla de las dunas, distancia del frente, polvo en el aire, cuánto se oscurece. */
export const HERRUMBRE = /* glsl */ `
// El viento sube la arena por la falda larga y la deja caer por la corta: la cresta queda filosa.
float duna(vec2 p,vec2 dir,float f,float s){ float x=dot(p,dir)*f+(f2(p*f*.55+s)-.5)*1.55,k=fract(x); k=k<.70?k/.70:(1.-k)/.30; return k*sqrt(k); }
float mapa(vec2 p){ vec2 q=p+uX.x*vec2(5.3,2.9),d=normalize(vec2(mix(.62,-.80,step(1.,uX.x)),.78)); return duna(q,d,.036,uX.x)*(2.4+5.2*ru(q*.017+2.))+duna(q,G*d,.13,3.)*.55*ru(q*.05+6.)+(ru(q*.05)-.5)*1.6; }
float gruesa(vec2 p){ vec2 q=p+uX.x*vec2(5.3,2.9),d=normalize(vec2(mix(.62,-.80,step(1.,uX.x)),.78)); return duna(q,d,.036,uX.x)*(2.4+5.2*ru(q*.017+2.))+(ru(q*.05)-.5)*1.6; } // sin las dunas chicas: alcanza para la sombra
void pie(inout vec3 o){ o.y+=mapa(o.xz); }
${MARCHA(90, 150, 0.6)}
#ifndef PREVIA
vec3 cielo(vec3 r,vec3 L){ float h=max(r.y,0.),s=max(dot(r,L),0.); return mix(vec3(.98,.78,.56),vec3(.78,.47,.27),smoothstep(0.,.6,h))+vec3(1.,.90,.70)*(pow(s,18.)*.22+pow(s,900.)); }
void main(){
  vec3 r=rayo(),o=uOjo,L=normalize(vec3(.80,.36,-.30)); pie(o); float t=marcha(o,r); vec3 c;
  if(t>0.){
    vec3 p=o+r*t; float e=.02+.0025*t; vec2 E=vec2(e,0.); float m0=mapa(p.xz); vec3 N=normalize(vec3(m0-mapa(p.xz+E),e,m0-mapa(p.xz+E.yx)));
    // Ondas que deja el viento: se dibujan mientras un píxel las pueda mostrar.
    float cerca=1./(1.+t*t*.010),px=t*.0016,fa=p.x*.9+p.z*2.1+(f2(p.xz*.35)-.5)*7.+(ru(p.xz*1.3)-.5)*1.1,on=sin(fa*4.6)*smoothstep(.34,.10,px*4.6)*(.35+.9*ru(p.xz*.16))+sin(fa*14.+ru(p.xz*2.3)*5.)*.32*smoothstep(.30,.08,px*14.); vec2 q=p.xz*26.;
    N=normalize(N+vec3(.28,0.,.66)*on*.34*smoothstep(.70,.94,N.y)+vec3(ru(q)-.5,0.,ru(q.yx+7.)-.5)*.16*cerca);
    float som=1.; { float k=.7,base=m0-gruesa(p.xz); for(int i=0;i<10;i++){ vec3 q=p+L*k; som=min(som,9.*(q.y-base-gruesa(q.xz))/k+.3); k*=1.55; } som=clamp(som,0.,1.); }
    c=mix(vec3(.78,.385,.17),vec3(.95,.58,.30),f3(p.xz*.5))*(.94+.12*ru(p.xz*41.))*(vec3(.50,.36,.33)*(.65+.35*N.y)+vec3(1.10,.90,.66)*max(dot(N,L),0.)*som); c=mix(c,vec3(.96,.74,.52),1.-exp(-t*t*.00020));
  } else c=cielo(r,L);
  // El polvo: una pared con cúmulos que llega, y después solo aire espeso.
  float T=1.,x0=uX.z>.01?.3:max(.3,(uX.y-21.)/max(.12,-r.z*.94-r.x*.16)),g=grano(),x=x0+g*(.6+x0*.014),fin=t>0.?t:x0+95.; vec3 col=vec3(0.); float w=uTiempo;
  if(uX.w>.001) for(int i=0;i<40;i++){
    if(x>fin||T<.02) break; vec3 p=o+r*x; float paso=(.6+(x-x0)*.052+x0*.014)*(1.+1.1*smoothstep(.56,.64,uP)); vec3 q=p+vec3(w*1.6,-w*.35,w*.9);
    float n=texture(uRuido,q*.0095).r*.62+texture(uRuido,q*.027+.4).r*.38,n2=texture(uRuido,q*.075).r*.7+texture(uRuido,q*.19+.2).r*.3;
    float D=-p.z*.94-p.x*.16-uX.y+(n-.5)*30.+(n2-.5)*8.,m=smoothstep(0.,3.5,D)*smoothstep(0.,6.,36.+(n-.5)*46.-p.y)*.42*(1.-smoothstep(.55,.7,uP)); m=max(m,uX.z*(.055+.16*n*n2)*2.2); if(m<.003){ x+=paso; continue; }
    float luz=clamp(.40+(n2-.5)*1.7+(n2-texture(uRuido,(q+L*3.)*.075).r)*1.6+(n-texture(uRuido,(q+L*9.)*.0095).r)*2.8+p.y*.010,0.,1.); vec3 k=mix(vec3(.45,.20,.08),vec3(1.,.75,.48),luz); k=mix(k,vec3(.80,.50,.28),uX.z*.55);
    float a=1.-exp(-m*paso); col+=T*a*k; T*=1.-a; x+=paso;
  }
  sale(sua(col+T*mix(c,c*vec3(.86,.72,.62),uX.w*.7)),1.-T);
}
#endif`;

/** Una grieta en el hielo. No hay aire: la única luz es la del cielo, que se queda arriba, y la de la sonda. */
export const ESCARCHA = /* glsl */ `
float eje(vec3 p){ return (ru(vec2(p.y*.045,p.z*.05+3.))-.5)*9.+(ru(vec2(p.y*.16,p.z*.14))-.5)*1.7; }
float pared(vec3 p){ float a=p.x-eje(p),l=a>0.?31.:0.; vec2 q=vec2(p.z*.55,p.y*.30)+l; float n=f3(q)*1.35+abs(ru(q*2.6)-.5)*.42,est=abs(fract(p.y*.42+ru(q*.7)*1.3)-.5)*.34; return 2.15+n*1.2+est-abs(a)+smoothstep(-3.,9.,p.y)*4.+smoothstep(-66.,-83.,p.y)*9.; }
#ifdef PREVIA
void main(){
  vec3 r=rayo((vQ*.5+.5)*uBloque*2.-1.),o=uOjo; o.x+=eje(o); float t=.1,a=.1;
  for(int i=0;i<88;i++){ float d=pared(o+r*t); if(d<.034*t) break; a=t; t+=max((d-.02*t)*.62,.007*t); if(t>85.) break; }
  gl_FragColor=vec4(a);
}
#else
void main(){
  vec3 r=rayo(),o=uOjo; o.x+=eje(o); float t=uHayPrevia>.5?max(.1,texelFetch(uPrevia,ivec2(gl_FragCoord.xy)/8,0).r*.985):.1,d=0.; bool agua=false; if(o.y+r.y*t<uX.x) t=.1;
  for(int i=0;i<88;i++){ vec3 p=o+r*t; d=pared(p); if(d<.0008*t) break; t+=max(d*.62,.0035*t); if(o.y+r.y*t<uX.x){ t=(uX.x-o.y)/r.y; agua=true; break; } if(t>85.) break; }
  vec3 p=o+r*t,cielo=mix(vec3(.80,.85,.97),vec3(.50,.58,.80),max(r.y,0.)),c;
  float hondo=smoothstep(4.,-42.,p.y),dia=exp(min(p.y+3.,0.)*.075),luzagua=exp((uX.x-p.y)*.085)*uX.z; vec3 mar=vec3(.10,.62,.66);
  if(t>85.) c=r.y>.05?mix(cielo,vec3(.004,.008,.03),smoothstep(2.,-30.,o.y)):mix(vec3(.004,.008,.03),mar*.12,uX.z);
  else if(agua){
    // Algo grande pasa por debajo, sin apuro: un cuerpo largo que ondula, a contraluz del agua.
    float w=uTiempo; vec2 q=p.xz-o.xz,s=G*(q-vec2(3.2+sin(w*.11)*1.6,-13.+cos(w*.09)*2.)); s.y+=sin(s.x*.42-w*.9)*1.15*smoothstep(-6.,9.,s.x)+sin(s.x*.17+w*.3)*.8;
    // Un cuerpo largo que ondula y se deshace hacia atrás, con velos a los lados. Tiene luces propias, y laten.
    float k=(s.x+7.)/27.,an=1.3*sqrt(clamp(k*6.,0.,1.))*pow(clamp(1.-k,0.,1.),.7),velo=1.9+1.2*sin(s.x*.8-w*1.4),bulto=smoothstep(1.,-.8,abs(s.y)-an)*smoothstep(-.03,.06,k)*smoothstep(1.,.6,k);
    bulto=max(bulto,.6*smoothstep(velo,-.2,abs(s.y)-an)*smoothstep(.02,.22,k)*smoothstep(.9,.35,k)); float dd=length(s-vec2(-7.,0.));
    vec2 u=vec2((fract(s.x*.40)-.5)*1.5,s.y); float luces=(exp(-dot(u,u)*26.)+exp(-dot(u,u)*3.5)*.30)*smoothstep(.08,.2,k)*smoothstep(.9,.6,k)*pow(.5+.5*sin(floor(s.x*.40)*1.1-w*1.5),4.);
    vec2 n=p.xz; vec3 N=normalize(vec3(ru(n*.8+w*.12)-ru(n*1.3-w*.1)+(ru(n*3.7+w*.3)-ru(n*3.7+.5+w*.3))*.5,3.4,ru(n.yx*.9-w*.11)-ru(n.yx*1.4+w*.13)+(ru(n.yx*3.3-w*.3)-ru(n.yx*3.3+.5-w*.3))*.5)+vec3(s.x+7.,0.,s.y)/max(dd,.4)*sin(dd*2.6-w*1.5)*exp(-dd*.22)*.6);
    float F=.03+.97*pow(1.-max(dot(-r,N),0.),5.),rayos=pow(clamp(1.17-pow(quiebre(mod(n*.42,6.2832)-250.,w*.35+3.)/(4.*.005*1000.),1.4),0.,1.),8.); vec3 V=mar*(.50+.55*f3(n*.16+w*.03)+.38*rayos)*(1.-bulto*.90)*exp(-length(q)*.018)*uX.z+vec3(.35,.85,1.)*luces*uX.z*.75; c=V+F*vec3(.10,.26,.34)*uX.z+vec3(.65,.9,1.)*pow(max(dot(reflect(r,N),-r),0.),60.)*.25;
  }else{
    float e=.012+.0022*t,cerca=1./(1.+t*t*.012); vec2 E=vec2(e,0.); vec3 N=normalize(vec3(pared(p+E.xyy)-pared(p-E.xyy),pared(p+E.yxy)-pared(p-E.yxy),pared(p+E.yyx)-pared(p-E.yyx)));
    vec2 z=p.zy; float ond=ru(z*.4)*1.6; N=normalize(N-vec3(0.,ru(z*5.)-ru(z*5.+.35)+(ru(z*17.)-ru(z*17.+.4))*.6,ru(z.yx*5.)-ru(z.yx*5.+.35))*.42*cerca);
    // Capas finas, una por cada temporada larga; polvo rojizo en unas pocas y fracturas que atrapan la luz.
    float capa=ru(vec2(p.y*.55+ond,3.)),fina=ru(vec2(p.y*5.5+ond*3.+f2(z*.8),9.)),hebra=ru(vec2(p.y*19.+ond*8.,z.x*.35)),frac=smoothstep(.030,.0,abs(ru(z*vec2(.9,.55)+ru(z*2.3)*.5)-.5))*smoothstep(.45,.7,ru(z*.33+4.)),lamp=max(dot(N,-r),0.)/(1.+t*t*.020);
    vec3 hielo=mix(vec3(.66,.77,.92),vec3(.22,.40,.70),smoothstep(.2,.85,capa*.7+fina*.3)); hielo*=.80+.32*hebra; hielo=mix(hielo,vec3(.46,.31,.33),smoothstep(.76,.90,fina)*smoothstep(.45,.75,hebra)*.55); hielo=mix(hielo,vec3(.16,.30,.50),hondo*.45);
    float nieve=smoothstep(.22,.70,N.y+(f5(z*2.2)-.5)*.22)*(1.-hondo*.6); hielo=mix(hielo,vec3(.80,.87,.96),nieve*.68);
    c=hielo*(lamp*1.12+dia*(.40+.55*max(N.y,0.)))+vec3(.10,.24,.62)*(.10*dia+.05)*(1.-lamp)+mar*luzagua*(.34+.62*max(-N.y,0.));
    c+=vec3(.55,.75,1.)*frac*(lamp*.22+dia*.10); c+=vec3(.75,.88,1.)*pow(max(dot(reflect(r,N),-r),0.),26.)/(1.+t*.09)*.5; c=mix(c,mix(vec3(.004,.008,.03),mar*.16,luzagua),1.-exp(-t*.026));
  }
  sale(c);
}
#endif`;

/** Lleva el lienzo a la pantalla. Suaviza los bordes dentados siguiendo su dirección, y donde hay volumen alisa el grano. */
export const FUNDE = /* glsl */ `
varying vec2 vQ; uniform sampler2D uImagen; uniform float uAlfa;
float lu(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
void main(){
  vec2 q=vQ*.5+.5,e=1./vec2(textureSize(uImagen,0)); vec4 M=texture2D(uImagen,q); vec3 m=M.rgb,c=m;
  if(M.a<.999){ vec2 b=e*.75; vec3 t=(texture2D(uImagen,q+b).rgb+texture2D(uImagen,q-b).rgb+texture2D(uImagen,q+b*vec2(1.,-1.)).rgb+texture2D(uImagen,q+b*vec2(-1.,1.)).rgb)*.25; m=c=mix(m,t,min(1.,(1.-M.a)*1.6)); }
  if(M.a>.4){
    float a=lu(texture2D(uImagen,q+e*vec2(-1.,-1.)).rgb),b=lu(texture2D(uImagen,q+e*vec2(1.,-1.)).rgb),d=lu(texture2D(uImagen,q+e*vec2(-1.,1.)).rgb),f=lu(texture2D(uImagen,q+e).rgb),l=lu(m),mi=min(l,min(min(a,b),min(d,f))),ma=max(l,max(max(a,b),max(d,f)));
    if(ma-mi>max(.035,ma*.10)){
      vec2 g=vec2(-((a+b)-(d+f)),(a+d)-(b+f)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+d+f)*.03,.008)),-6.,6.)*e;
      vec3 u=.5*(texture2D(uImagen,q-g*.167).rgb+texture2D(uImagen,q+g*.167).rgb),v=u*.5+.25*(texture2D(uImagen,q-g*.5).rgb+texture2D(uImagen,q+g*.5).rgb); float k=lu(v); c=k<mi||k>ma?u:v;
    }
  }
  gl_FragColor=vec4(c,uAlfa);
}`;

/** Los mantos de nubes de Coloso: volumen puro. */
export const NUBES_COLOSO = (m: number[]) => COMUN + /* glsl */ `
const vec3 LUZ=vec3(.62,.50,-.60); uniform vec4 uRayo;
float masa(vec3 p,bool fina){
  // Cada capa es un manto macizo con cúmulos arriba; entre una y otra el aire queda limpio y se ve la siguiente.
  float d=min(abs(p.y+${m[0]}.),min(abs(p.y+${m[1]}.),abs(p.y+${m[2]}.)*.85)); if(d>4.4) return 0.;
  vec3 q=p+vec3(0.,-uTiempo*.10,-uTiempo*.55);
  float n=texture(uRuido,q*vec3(.019,.026,.019)).r*.62+texture(uRuido,q.zyx*.058+.31).r*.38;
  if(fina) n+=(texture(uRuido,q*.17+.7).r-.5)*.20+(texture(uRuido,q*.43).r-.5)*.07;
  return clamp((smoothstep(.22,.78,n)*5.2-.9-d)*1.15,0.,1.);
}
// Del crema de las nubes altas al ocre, al azul del agua y a nada.
vec3 tono(vec3 a,vec3 b,vec3 c,vec3 d,float h){ return mix(mix(mix(a,b,smoothstep(15.,22.,h)),c,smoothstep(30.,36.,h)),d,smoothstep(42.,47.,h)); }
void main(){
  vec3 r=rayo(),o=uOjo; float hondo=uX.x,x=.1+grano()*.3,T=1.,sol=max(dot(r,normalize(LUZ)),0.); vec3 col=vec3(0.);
  for(int i=0;i<62;i++){
    float paso=.17+x*.043; vec3 p=o+r*x; float m=masa(p,x<14.);
    if(m>.004){
      float h=-p.y, tapa=masa(p+LUZ*.9,false)*.6+masa(p+LUZ*2.4,false)*.4, luz=clamp(1.-tapa,0.,1.)*mix(1.,.72,m);
      vec3 claro=tono(vec3(.93,.89,.66),vec3(.86,.55,.25),vec3(.33,.47,.49),vec3(.04,.06,.05),h), sombra=tono(vec3(.30,.32,.16),vec3(.27,.13,.05),vec3(.05,.09,.10),vec3(.008,.012,.010),h);
      vec3 k=mix(sombra,claro,luz)+claro*pow(sol,6.)*(1.-m)*.35;
      vec3 d=p-o-uRayo.xyz; k+=vec3(.72,.86,.80)*uRayo.w*exp(-dot(d,d)*.022);
      vec3 bruma=tono(vec3(.40,.43,.22),vec3(.43,.25,.11),vec3(.08,.13,.14),vec3(.008,.012,.010),mix(hondo,h,.5)); k=mix(bruma,k,exp(-x*.034));
      float a=1.-exp(-m*paso*2.1); col+=T*a*k; T*=1.-a; if(T<.02) break;
    }
    x+=paso; if(x>52.) break;
  }
  float mira=hondo-r.y*14.; vec3 fondo=tono(vec3(.36,.40,.20),vec3(.42,.24,.10),vec3(.07,.12,.13),vec3(.008,.012,.010),max(mira,0.)); fondo+=vec3(.85,.72,.46)*pow(sol,12.)*.42*(1.-smoothstep(10.,30.,hondo));
  sale(col+T*fondo,1.);
}`;

/** Partículas que pasan de largo: dan la velocidad. */
export const COPOS = /* glsl */ `
attribute float aCola; uniform float uTiempo,uAspecto,uCabeceo,uHondo,uCorre,uVel,uCostado; varying float vA;
void main(){ vec3 p=position; float v=.8+fract(p.x*7.3)*.5,a=mod(p.y+uTiempo*uVel*v+uHondo*2.4,16.)-8.-aCola*(.02+uVel*.012+uCorre*.5)*v;
  p=uCostado>.5?vec3(-a*1.6,p.x*.5,p.z):vec3(p.x,a,p.z);
  float s=sin(-uCabeceo),c=cos(-uCabeceo); vec3 q=vec3(p.x,p.y*c+p.z*s,p.z*c-p.y*s); float w=-q.z; vA=(1.-aCola)*smoothstep(9.,3.,w)*smoothstep(.4,1.4,w);
  gl_Position=vec4(q.x*1.35/uAspecto,q.y*1.35,0.,max(w,.01)); if(w<.1) gl_Position=vec4(2.,2.,2.,1.); }`;
