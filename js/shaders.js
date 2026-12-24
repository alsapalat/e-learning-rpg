/* ---------- 3. Shaders ---------- */
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
`,NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`,SUN=`
uniform sampler2DShadow uSh;uniform mat4 uLVP;uniform vec3 uL;uniform float uT;
float gobo(vec3 w){vec2 q=w.xz-uL.xz/uL.y*w.y;float n=vn(q*.33+uT*.03)*.65+vn(q*1.05-uT*.02)*.35;return mix(.3,1.,smoothstep(.3,.52,n));}
float shRaw(vec3 w){vec3 s=(uLVP*vec4(w,1)).xyz*.5+.5;if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1))))return 1.;return texture(uSh,s);}
`;
const SCENE_VS=HEAD+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aX;
uniform mat4 uVP;uniform vec3 uRight;uniform float uT,uMir,uWL,uWind,uPad;
out vec3 vW,vN;out vec2 vU;out float vA,vHalf;flat out int vK,vSee;
void main(){vec3 p=aP;vK=int(aX.z+.5);vSee=0;if(vK==6){vK=1;vSee=1;}if(vK==1||vK==4)p+=uRight*aX.x;
p.x+=(sin(uT*1.5+aP.x*.8+aP.z*.5)+.4*sin(uT*3.7+aP.x*2.))*aX.y*uWind;
if(vK==5){vK=2;p.y-=(1.-uPad)*.3;}vW=p;vN=aN;vU=aU;vA=aX.w;vHalf=abs(aX.x);if(uMir>.5)p.y=2.*uWL-p.y;gl_Position=uVP*vec4(p,1);}`;
const SHADOW_FS=HEAD+`in vec2 vU;flat in int vK;uniform sampler2D uA;void main(){if(vK>1||texture(uA,vU).a<.5)discard;}`;
const SCENE_FS=HEAD+NOISE+SUN+`
in vec3 vW,vN;in vec2 vU;in float vA,vHalf;flat in int vK,vSee;out vec4 o;
uniform sampler2D uA,uNm,uRf;uniform vec3 uSunC,uSky,uGnd,uFogC,uCam;uniform vec4 uLp[9];uniform vec3 uLc[9];
uniform vec2 uRes;uniform vec4 uFleck;uniform vec4 uSee;uniform float uFlat,uMir,uWL,uLamp,uFogS,uFogD,uMist,uPad,fN,fS,fL,fR,fF,fA,uRfOn;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 fog(vec3 c){float d=distance(vW,uCam);float f=1.-exp(-max(0.,d-uFogS)*uFogD);
 float m=uMist*exp(-max(vW.y,0.)*.9)*smoothstep(.3,.75,vn(vW.xz*.28+vec2(uT*.06,uT*.03)))*smoothstep(uFogS-6.,uFogS+9.,d);
 return mix(c,uFogC,clamp(f+m,0.,.92)*fF);}
void main(){
 if(uMir>.5&&(vK==2||vK==3||vW.y<uWL))discard;
 if(vK==4){if(uFlat>.5)discard;o=vec4(vN,1);return;}
 vec3 N=normalize(vN),V=normalize(uCam-vW),a;float em=0.,sp=0.;bool water=vK==2||vK==3;
 vec3 nn=N;
 if(!water){
  // crisp-but-antialiased pixel sampling
  vec2 p=vU*2048.,s=floor(p+.5);p=s+clamp((p-s)/max(fwidth(p),1e-4),-.5,.5);vec2 u=p/2048.;
  vec4 t=texture(uA,u);if(t.a<.5)discard;
  if(vSee==1&&uMir<.5&&vW.z>uSee.z+.35){vec2 g=floor(gl_FragCoord.xy/max(2.,uSee.w*.03));if(distance(gl_FragCoord.xy,uSee.xy)<uSee.w*(.85+.15*h21(g))&&mod(g.x+g.y,2.)<1.5*step(.0,1.))if(mod(g.x,2.)+mod(g.y,2.)>.5)discard;}a=lin(t.rgb);
  if(uFlat>.5){o=vec4(a,1);return;}
  vec3 m=texture(uNm,u).xyz;em=m.z;vec2 q=(m.xy*2.-1.)*fN;
  vec3 T=normalize(cross(abs(N.y)>.95?vec3(0,0,-1):vec3(0,1,0),N)),B=cross(N,T);
  nn=normalize(T*q.x+B*q.y+N*sqrt(max(.05,1.-dot(q,q))));
 }else{
  vec2 g=floor((vK==2?vW.xz:vW.xy)*32.)/32.;float n,shore=min(vA*1.,1.);bool still=vK==2&&vW.y>0.&&vW.y<.2;float T=still?uT*.12:uT;
  if(vK==3){n=vn(vec2(g.x*7.,g.y*1.3+uT*3.2));float ft=smoothstep(.45,0.,g.y-uWL)*.6+smoothstep(1.35,1.72,g.y)*.3;a=mix(vec3(.13,.26,.38),vec3(.86,.88,.92),floor(clamp(n*.9+ft,0.,1.)*4.)/4.);nn=normalize(vec3((n-.5)*.8,.4,1));}
  else{n=vn(vec2(g.x*2.2+sin(g.y*2.+T)*.3,g.y*.9-T*.9));float n2=vn(g*vec2(4.,1.7)+vec2(3.,-T*1.4));
   a=mix(vec3(.24,.42,.5),vec3(.085,.17,.3),floor(shore*3.+n)/3.);
   float foam=step(.93,n2+(1.-smoothstep(0.,.22,vA))*.42);
   float fall=step(vW.y,0.)*smoothstep(9.8,8.,vW.z);foam=max(foam,step(.55,n2*.5+fall*.7));
   foam=max(foam,step(.84,n)*step(.5,n2));if(still)foam=0.;a=mix(a,vec3(.9,.88,.88),foam*.85);
   float fl=step(1.-uFleck.w*(still?.72:1.),vn(floor((g-vec2(sin(g.y*.7)*.2,T*.62))*10.6)*.93))*step(.42,vn(g*.8-vec2(0,T*.5)));a=mix(a,uFleck.rgb,fl);foam=max(foam,fl);sp=1.-foam;
   nn=normalize(vec3((n-.5)*.5,1,(n2-.5)*.5));}
  if(uFlat>.5){o=vec4(a,1);return;}
 }
 float sh=1.;
 if(fS>.5){vec3 w=vW+N*.05+(vK==1?uL*(.12+vHalf*1.05):vec3(0));float j=h21(gl_FragCoord.xy)*6.28;vec2 r=vec2(cos(j),sin(j))*.045;
  vec3 R2=normalize(cross(uL,vec3(0,1,0))),U2=cross(R2,uL);
  sh=(shRaw(w+R2*r.x+U2*r.y)+shRaw(w-R2*r.x-U2*r.y)+shRaw(w+R2*r.y-U2*r.x)+shRaw(w-R2*r.y+U2*r.x))*.25;sh*=gobo(vW);}
 float wrap=vK==1?.35:0.,nl=clamp((dot(nn,uL)+wrap)/(1.+wrap),0.,1.);
 float ao=mix(1.,vK==2?1.:vA,fA);
 vec3 L=mix(uGnd,uSky,nn.y*.5+.5)*ao*ao+uSunC*nl*sh*mix(1.,ao,.4);
 if(fL>.5)for(int i=0;i<9;i++){vec3 d=uLp[i].xyz-vW;float r2=dot(d,d),r=sqrt(r2);d/=r;float at=pow(clamp(1.-r/uLp[i].w,0.,1.),2.)/(1.+r2*.35);
  L+=uLc[i]*at*clamp((dot(nn,d)+.3)/1.3,0.,1.)*mix(1.,ao,.6);}
 vec3 c=a*L;
 c+=a*em*(fL>.5?uLamp*3.2:.25);
 if(vK==2&&fR>.5){vec3 h=normalize(uL+V);float fr=.22+.55*pow(1.-max(dot(V,vec3(0,1,0)),0.),2.);
  vec3 rf=mix(uSky,uFogC,.5);if(uRfOn>.5&&vW.y<0.)rf=texture(uRf,gl_FragCoord.xy/uRes+nn.xz*vec2(.09,.13)).rgb;
  c=mix(c,rf,fr*sp);c+=uSunC*sh*step(.985,dot(normalize(nn+vec3(0,.0,0)),h)+.02*h21(floor(vW.xz*32.)+floor(uT*6.)))*sp*1.2;}
 o=vec4(fog(c),1);}`;
const FULL_VS=HEAD+`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;
// light shafts: march the shadow map; lantern halos: closed-form integral along the ray
const VOL_FS=HEAD+NOISE+SUN+`in vec2 v;out vec4 o;uniform sampler2D uD;uniform mat4 uIVP;uniform vec3 uCam,uSunC;uniform float uShaft,uHalo,fG,fL;uniform vec4 uLp[9];uniform vec3 uLc[9];
void main(){vec4 q=uIVP*vec4(vec3(v,texture(uD,v).r)*2.-1.,1);vec3 e=q.xyz/q.w-uCam;float t1=length(e);vec3 d=e/t1,c=vec3(0);
 if(fG>.5){float t0=max(0.,(uCam.y-8.)/-d.y);float n=20.,s=max(0.,t1-t0)/n,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),a=0.;
  for(float i=0.;i<n;i++){vec3 p=uCam+d*(t0+s*(i+j));float g=gobo(p);a+=shRaw(p)*g*g*exp(-max(p.y,0.)*.16);}c+=uSunC*a*s*uShaft;}
 if(fL>.5)for(int i=0;i<9;i++){vec3 k=uCam-uLp[i].xyz;float b=dot(d,k),s=1./sqrt(max(dot(k,k)-b*b,0.)+.12);float l=s*(atan((t1+b)*s)-atan(b*s));c+=uLc[i]*max(0.,l-.45)*uHalo;}
 o=vec4(c,1);}`;
const COMB_FS=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uC,uV;uniform vec2 uPx;void main(){vec3 g=vec3(0);for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)g+=texture(uV,v+(vec2(x,y)-.5)*uPx).rgb;o=vec4(texture(uC,v).rgb+g/16.,1);}`;
const COC=`uniform float uNear,uFar,uFocus,uAp;float coc(float z){float d=uNear*uFar/(uFar-z*(uFar-uNear));float c=(d-uFocus)/d*uAp;return clamp(sign(c)*max(0.,abs(c)-.12),-1.,1.);}`;
const HALF_FS=HEAD+COC+`in vec2 v;out vec4 o;uniform sampler2D uC,uD;void main(){o=vec4(min(texture(uC,v).rgb,vec3(12)),coc(texture(uD,v).r));}`;
const DOF_FS=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform float uRad;
void main(){vec4 c=texture(uC,v);vec3 s=c.rgb;float w=1.,nr=max(0.,-c.a);
 for(int i=1;i<36;i++){float r=sqrt(float(i)/36.),a=float(i)*2.39996;vec4 t=texture(uC,v+vec2(cos(a),sin(a))*r*uRad*uPx);
  float ac=t.a>c.a+.05?min(abs(t.a),abs(c.a)):abs(t.a);float k=smoothstep(r-.12,r+.06,ac);k*=1.+dot(t.rgb,vec3(.2));s+=t.rgb*k;w+=k;nr+=max(0.,-t.a)*step(r,-t.a+.05);}
 o=vec4(s/w,max(max(0.,c.a),nr/9.));}`;
const DOWN_FS=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)c+=min(texture(uC,v+vec2(x,y)*uPx).rgb,vec3(8));c*=.25;
 if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.4,l);}o=vec4(c,1);}`;
const UP_FS=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;void main(){vec3 c=texture(uC,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?1.:-1.,(i&1)==0?1.:-1.);c+=texture(uC,v+d*uPx).rgb*1.;vec2 e=i<2?vec2(d.y,0):vec2(0,d.y);c+=texture(uC,v+e*uPx).rgb*2.;}o=vec4(c/16.,1);}`;
const FINAL_FS=HEAD+NOISE+COC+`in vec2 v;out vec4 o;uniform sampler2D uC,uB,uBl,uD,uRaw;uniform vec2 uRes;uniform float uCut,uBloom,uT,uExp,uSat,uDpr,fD,fB,fC;uniform int uStyle;uniform vec3 uLo,uHi;
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float ld(vec2 u){float z=texture(uD,u).r;return uNear*uFar/(uFar-z*(uFar-uNear));}
vec3 shade(vec2 u){vec3 c=texture(uC,u).rgb;if(fD>.5&&uStyle!=2&&uStyle!=3){vec4 b=texture(uB,u);float k=max(abs(coc(texture(uD,u).r)),b.a);c=mix(c,b.rgb,smoothstep(.03,.3,k));}
 if(fB>.5)c+=texture(uBl,u).rgb*uBloom*(uStyle==3?.35:1.);c=aces(c*uExp);c=pow(c,vec3(1./2.2));
 if(fC>.5){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c*=mix(uLo,uHi,smoothstep(.0,.75,l));c=mix(c,c*c*(3.-2.*c),.5);vec2 q=u-.5;c*=1.-dot(q,q)*.85;}return c;}
const float B4[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main(){vec2 u=v;vec3 c;
 if(v.x<uCut){o=vec4(pow(texture(uRaw,v).rgb,vec3(1./2.2)),1);return;}
 if(uStyle==1){c=shade(u);}
 else if(uStyle==2){ // ink outline + stepped tones
  c=shade(u);vec2 p=1.25*uDpr/uRes;float d=ld(u),e=0.;for(int i=0;i<4;i++){vec2 k=i<2?vec2(i==0?1:-1,0):vec2(0,i==2?1:-1);e+=max(0.,ld(u+k*p)-d);}
  float l=max(max(c.r,c.g),c.b),s=(floor(l*5.+.25)+.35)/5.;c*=mix(1.,s/max(l,.02),.8);c=mix(vec3(dot(c,vec3(.33))),c,1.18);c=mix(c,vec3(.11,.06,.13),smoothstep(.25,.7,e));}
 else if(uStyle==3){ // four-tone handheld with ordered dither
  float px=max(2.,floor(2.*uDpr+.5));vec2 g=floor(gl_FragCoord.xy/px);c=shade((g+.5)*px/uRes);float l=dot(c,vec3(.35,.5,.15));l=smoothstep(.1,1.,l);vec2 cu=(g+.5)*px/uRes,st=px/uRes;float d0=ld(cu),e=max(max(ld(cu+vec2(st.x,0))-d0,ld(cu-vec2(st.x,0))-d0),ld(cu+vec2(0,st.y))-d0);if(e>.6)l=0.;ivec2 b=ivec2(g)&3;
  float q=clamp(floor(l*3.+(B4[b.y*4+b.x]+.5)/16.),0.,3.);c=q<.5?vec3(.13,.09,.2):q<1.5?vec3(.36,.24,.4):q<2.5?vec3(.84,.49,.42):vec3(.98,.88,.7);
  vec2 f=mod(gl_FragCoord.xy,px);if(f.x<1.||f.y<1.)c*=.93;}
 else if(uStyle==4){ // CRT
  vec2 q=u*2.-1.;q*=1.+dot(q.yx*q.yx,vec2(.022,.035).yx)*.9;u=q*.5+.5;if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))){o=vec4(.03,.02,.04,1);return;}
  float ca=.0013;c=vec3(shade(u+vec2(ca,0)).r,shade(u).g,shade(u-vec2(ca,0)).b);float ln=u.y*uRes.y/(3.*uDpr);float s=.5+.5*cos(ln*6.283);c*=mix(1.18,.62,s*(1.-.45*c.g));
  float m=mod(floor(gl_FragCoord.x/uDpr),3.);c*=mix(vec3(.86),vec3(1.25),vec3(m<.5,m>.5&&m<1.5,m>1.5));}
 c+=(h21(gl_FragCoord.xy+fract(uT))-.5)/200.;o=vec4(c,1);}`;
