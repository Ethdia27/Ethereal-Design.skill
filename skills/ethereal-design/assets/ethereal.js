/*!
 * ethereal.js: long-exposure atmosphere for the ethereal-design skill. MIT.
 *
 * No dependencies, no build step, works from file://.
 *
 *   <div class="eth-scene" data-ethereal="crowd" data-focus="0.5 0.45" aria-hidden="true"></div>
 *   <script src="ethereal.js" defer></script>
 *
 * Scenes:  apparition | crowd | trails | passage | photo
 * Options: data-focus="x y"   where the still subject sits, 0..1 from the top left
 *          data-focus-narrow  same, used when the element is taller than it is wide
 *          data-motion="1"    speed and smear multiplier, 0..2
 *          data-scale="1"     subject size
 *          data-pixels        render budget, default 520000. Raise it only for exported stills
 *          data-src           photo scene: image URL (same origin, or CORS enabled)
 *          data-angle="20"    photo scene: smear direction in degrees
 *          data-radius="0.3"  photo scene: radius that stays sharp around the focus
 *          data-tone="0.8"    photo scene: 0 keeps the photo's colour, 1 is full duotone
 *          data-ghost="0.5"   photo scene: strength of the hot double exposure
 *
 * Colour comes from CSS custom properties on the element, so CSS stays the only palette:
 *   --eth-void --eth-deep --eth-field --eth-light --eth-hot --eth-ink   (#rrggbb)
 *
 * JS API:  const s = Ethereal.mount(el, {scene:'crowd'});
 *          s.still(0..1)   1 = the world holds its breath. Ease toward it when the user attends.
 *          s.refresh()     re-read palette, focus and options after changing them
 *          s.destroy()
 *          el.ethereal     the instance of an auto-mounted element
 */
(function (root) {
  'use strict';

  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  var HEAD = [
    'precision highp float;',
    'uniform vec2 uRes,uFocus;uniform float uT,uStill,uMotion,uScale;',
    'uniform vec3 cVoid,cDeep,cField,cLight,cHot,cInk;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
    // tapered capsule
    'float cap(vec2 p,vec2 a,vec2 b,float r,float s){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}',
    'float ell(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}',
    'float ink(float d,float w){return smoothstep(w,-w,d);}',
    'float amp(){return uMotion*(1.-.82*uStill);}',
    // finishing: vignette, lifted blacks, dither (dither is what stops banding in dark gradients)
    'vec3 finish(vec3 c,vec2 uv){vec2 q=uv-.5;c*=1.-dot(q,q)*.55;c=max(c,cVoid*.72);',
    ' float g=hash(gl_FragCoord.xy+fract(uT)*61.);return c+(g-.5)*.035;}'
  ].join('\n');

  var SCENES = {};

  // One figure, exposed several times, with a hot veil dragged off the head and shoulder.
  SCENES.apparition = [
    'float man(vec2 p){',
    ' float h=ell(p-vec2(.035,.185),vec2(.058,.074));',
    ' h=smin(h,cap(p,vec2(.02,.13),vec2(-.005,.04),.036,.05),.03);',
    ' float b=cap(p,vec2(-.02,-.03),vec2(-.035,-.75),.092,.15);',
    ' return smin(h,b,.075);}',
    'float veil(vec2 p){',
    ' float h=ell(p-vec2(.035,.185),vec2(.082,.092));',
    ' return smin(h,cap(p,vec2(.03,.12),vec2(-.15,-.1),.062,.018),.06);}',
    'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-uFocus*uRes)/uRes.y;',
    ' float t=uT*.12;float A=amp();',
    // air: two hues drifting, combed by wind
    ' vec2 w=rot(-.22)*p;float comb=fbm(vec2(w.x*1.3-t*.6,w.y*26.));',
    ' float cloud=fbm(p*1.6+vec2(t*.5,-t*.2));',
    ' vec3 c=mix(cField,cLight,smoothstep(.25,.95,cloud*.75+uv.y*.45));',
    ' c=mix(c,cDeep,smoothstep(.7,-.1,uv.y+cloud*.25)*.55);c*=.9+.2*comb;',
    // ground, smeared the same way as the air
    ' float ridge=-.34+p.x*.2+.03*fbm(vec2(p.x*3.,1.))+(comb-.5)*.05;',
    ' vec3 earth=mix(cVoid,cDeep,.2+.45*fbm(vec2(w.x*4.,w.y*40.)));',
    ' c=mix(c,earth,smoothstep(.09,-.09,p.y-ridge));',
    ' vec2 q=p/uScale;vec2 sway=vec2(.012*sin(uT*.31),.006*sin(uT*.23))*uMotion;q-=sway;',
    ' float b=0.;for(int i=0;i<6;i++){float f=float(i)/5.;vec2 o=vec2(.15*f+.03*sin(uT*.17+f*3.),-.02*f)*A;',
    '  b+=ink(man(q-o),.016+.07*f)*mix(.85,.16,f);}',
    ' b=1.-exp(-b*1.9);b*=.94+.1*comb;',
    ' vec3 body=mix(cVoid*.8,cDeep,.06+.3*smoothstep(-.1,-.7,q.y)*comb);',
    ' body=mix(body,cHot*.55,.5*smoothstep(-.12,-.5,q.y)*fbm(vec2(q.x*30.,q.y*2.)));',
    ' c=mix(c,body,clamp(b,0.,.96));',
    // the veil: many exposures swept along an arc
    ' float r=0.;vec2 qq=q+(vec2(fbm(q*7.+t),fbm(q*7.+9.-t))-.5)*.05*A;',
    ' float jit=hash(gl_FragCoord.xy);',
    ' for(int i=0;i<14;i++){float f=(float(i)+jit)/14.-.42;vec2 o=vec2(f*.2,.09*f*f-.02*f)*(.25+A);',
    '  r+=ink(veil(rot(f*.75*A)*(qq-o)),.018);}r/=14.;',
    ' vec2 fq=rot(.62)*(q+vec2(0.,.35*q.x*q.x));float fib=fbm(vec2(fq.x*5.+t,fq.y*58.));float fib2=fbm(vec2(fq.x*9.-t,fq.y*120.));',
    ' r*=.35+.85*fib+.35*fib2;',
    ' vec3 heat=mix(mix(cHot,cHot.brg,.22)*.95,cHot*1.14,smoothstep(.12,.55,r));',
    ' heat+=cHot*.35*smoothstep(.62,.95,fib2)*smoothstep(.3,.6,r);',
    ' c=mix(c,heat,smoothstep(.03,.6,r)*.92);',
    ' float skull=ink(ell(q-vec2(.034,.198),vec2(.05,.068)),.022);skull=max(skull,.75*ink(cap(q,vec2(.03,.14),vec2(-.01,.0),.03,.07),.04));',
    ' c=mix(c,mix(cVoid,cHot,.3+.3*fib),skull*.62);',
    ' gl_FragColor=vec4(finish(c,uv),1.);}'
  ].join('\n');

  // Everyone is moving. One person, turned away from us, is not.
  SCENES.crowd = [
    'float man(vec2 p){float h=ell(p-vec2(0.,.2),vec2(.056,.074));',
    ' float n=cap(p,vec2(0.,.14),vec2(0.,.05),.034,.046);',
    ' vec2 m=vec2(abs(p.x),p.y);float b=cap(p,vec2(0.,-.04),vec2(0.,-.9),.095,.135);',
    ' b=smin(b,cap(m,vec2(.0,.015),vec2(.105,-.035),.045,.04),.05);b=smin(b,cap(m,vec2(.112,-.05),vec2(.135,-.42),.04,.034),.03);',
    ' return smin(smin(h,n,.03),b,.045);}',
    // hand-placed: x as a share of the half width, y, scale, distance
    'vec4 spot(int i){if(i==0)return vec4(-.74,.25,.78,1.);if(i==1)return vec4(.8,.29,.74,1.);if(i==2)return vec4(.12,.33,.78,.95);',
    ' if(i==3)return vec4(.47,.2,.8,.8);if(i==4)return vec4(-.34,.22,.92,.75);if(i==5)return vec4(.74,.12,1.02,.6);',
    ' if(i==6)return vec4(-.62,.06,1.12,.42);if(i==7)return vec4(.92,-.02,1.25,.25);return vec4(-.98,-.1,1.4,.05);}',
    'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-uFocus*uRes)/uRes.y;',
    ' float t=uT*.1;float A=amp();float hw=max(uRes.x/uRes.y*.5,.42);',
    ' vec2 w=rot(1.05)*p;float s=fbm(vec2(w.x*1.1+t,w.y*7.));float s2=fbm(vec2(w.x*2.-t,w.y*30.));',
    ' vec3 c=mix(cDeep,cField,smoothstep(.15,.7,s+uv.y*.3));c=mix(c,cLight,smoothstep(.36,.66,s)*(.55+.85*s2));',
    ' for(int i=0;i<9;i++){float k=float(i);vec4 S=spot(i);float far=S.w;float side=sign(S.x);',
    '  vec2 pos=vec2(S.x*hw+sin(uT*(.09+.05*hash(vec2(k,9.1)))+k*2.)*.06*uMotion*(1.-.7*uStill),S.y);',
    '  vec2 q=(p-pos)/S.z;float d=0.,rim=0.,hd=0.;vec2 dir=normalize(vec2(.42*side+.1,1.));float lift=sin(uT*.6+k*1.7)*.006*A;q.y-=lift;',
    '  for(int j=0;j<5;j++){float f=float(j)/4.-.5;vec2 z=q-dir*f*.12*A;float m=man(z);',
    '   d+=ink(m,.016+.03*A);rim+=smoothstep(.04,0.,abs(m-.002))*smoothstep(-.02,.16,z.x*-side*.8+z.y*.5);',
    '   hd+=ink(ell(z-vec2(0.,.205),vec2(.05,.066)),.03);}',
    '  d/=5.;rim/=5.;hd/=5.;vec2 rq=rot(1.2)*q;float cloth=fbm(vec2(rq.x*2.5+k,rq.y*36.));',
    '  vec3 coat=mix(cVoid,cDeep,far*.85+.35*cloth*far);coat+=cField*.5*smoothstep(.5,.85,cloth)*(.25+.5*far);',
    '  c=mix(c,coat,d*mix(.98,.86,far));',
    '  vec3 skin=mix(coat,mix(cField,cLight,.35),.55*(.4+far));if(i==3)skin=cHot*1.05;',
    '  c=mix(c,skin,smoothstep(.15,.85,hd)*(i==3?.97:.7*(.6+cloth*.6)));',
    '  c+=mix(cField,cLight,.7)*rim*.5*(.35+far*.7)*(.5+cloth);}',
    // the still one
    ' vec2 q=p/uScale;q.y+=.002*sin(uT*.8);float m=man(q);c=mix(c,cVoid,smoothstep(.16,0.,m)*.4);',
    ' float cloth=fbm(q*vec2(44.,7.));vec3 coat=mix(cVoid*.7,cDeep*.75,.1+.4*cloth*smoothstep(.15,-.5,q.y));',
    ' coat+=cField*.5*smoothstep(-.028,.0,m)*smoothstep(-.02,.14,q.y*.3-q.x);',
    ' coat*=1.-.35*smoothstep(.004,0.,abs(q.x-.004*sin(q.y*9.)))*step(q.y,-.05);',
    ' c=mix(c,coat,ink(m,.004));',
    // pale bob, seen from behind: a cap of hair over a slightly wider, cropped lower half
    ' float wisp=(vn(vec2(atan(q.x,q.y-.2)*7.,3.))-.5)*.007+(vn(vec2(atan(q.x,q.y-.2)*40.,5.))-.5)*.002;',
    ' float top=ell(q-vec2(0.,.213),vec2(.06,.064));float bob=cap(q,vec2(0.,.195),vec2(0.,.158),.058,.057);',
    ' float hair=smin(top,bob,.02)+wisp;hair=max(hair,.121+.012*vn(vec2(q.x*110.,1.))+q.x*q.x*3.-q.y);',
    ' float ang=q.x/(.022+.052*smoothstep(.285,.17,q.y));float strand=.3*vn(vec2(ang*9.,q.y*9.))+.35*vn(vec2(ang*34.+q.y*30.,q.y*8.))+.35*vn(vec2(ang*78.+4.,q.y*12.));',
    ' float lit=smoothstep(.09,-.07,q.x)*.55+smoothstep(.12,.27,q.y)*.55;',
    ' vec3 pale=mix(cDeep*.8,cInk,clamp(lit*(.42+.85*strand)+.1,0.,1.));pale=mix(pale,cVoid,.55*smoothstep(-.022,.0,hair)*smoothstep(-.02,.06,q.x));',
    ' c=mix(c,pale,ink(hair,.0085));',
    // collar stands up over the nape
    ' float col=cap(vec2(abs(q.x),q.y),vec2(0.,.076),vec2(.04,.066),.03,.022);c=mix(c,cVoid*.75+cField*.22*smoothstep(-.012,0.,col)*smoothstep(.05,-.05,q.x),ink(col,.004));',
    ' gl_FragColor=vec4(finish(c,uv),1.);}'
  ].join('\n');

  // Night road, shutter open. Every light becomes a line.
  SCENES.trails = [
    // lines thinner than a pixel near the vanishing point fade out instead of breaking into dots
    'float streak(float a,float r,float r0,float f,float s){float n=vn(vec2(a*f,r*1.3+s));float m=vn(vec2(a*f*3.1+7.,r*2.1+s*1.4));float px=f/(r0*uRes.y);return mix(.1,pow(n,5.)*2.4,1.-smoothstep(.2,.55,px))+pow(m,9.)*2.6*(1.-smoothstep(.06,.17,px));}',
    'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-uFocus*uRes)/uRes.y/uScale;',
    ' float t=uT*.35*(1.-.8*uStill)*uMotion;float A=.35+.65*amp();float asp=uRes.x/uRes.y;',
    ' vec3 c=mix(cVoid,cDeep,.35*fbm(p*2.+3.));',
    ' c+=cHot*.1*fbm(p*3.+vec2(0.,t*.1))*smoothstep(.55,0.,abs(p.y));',
    ' float heat=0.,core=0.;',
    // the road: polar streaks bending outward from the vanishing point
    ' vec2 q=p-vec2(0.,-.03);float r=length(q)+.0001;float a=atan(q.x,-q.y);',
    ' float bend=a+.22*sin(r*4.+.6)*sign(a);float lr=log(r+.04)*1.6;',
    ' float below=smoothstep(.02,-.05,q.y);',
    ' float R=smoothstep(.5,.66,bend)*smoothstep(1.12,.86,bend);float L=smoothstep(-.78,-.98,bend)*smoothstep(-1.5,-1.28,bend);',
    ' float road=streak(bend+.05*fbm(vec2(r*3.,1.)),lr,r*uScale,34.,-t)*(R*1.5+L*1.15)*below*smoothstep(.02,.16,r);',
    ' heat+=road*1.25;core+=road*road*.55;',
    // the plume: light flung upward, an S-curve with fibres
    ' float y=p.y;float cx=.02+.36*smoothstep(-.02,.56,y)*sin(y*3.1+.25)-.19*sin(y*7.2+.4)*exp(-y*1.7)+.02*sin(uT*.21+y*4.)*A;',
    ' float width=.035+.21*smoothstep(0.,.3,y)*(1.-.35*smoothstep(.35,.62,y));float u=(p.x-cx)/width;',
    ' float env=exp(-u*u*1.5)*smoothstep(-.03,.07,y)*smoothstep(.74,.42,y);',
    ' float fold=fbm(vec2(u*1.7+sin(y*5.+t*.3)*.6,y*3.2-t*.5));',
    ' float fibre=vn(vec2(u*17.+fold*6.,y*2.4-t))*.6+vn(vec2(u*43.+fold*9.,y*3.4-t*1.4))*.4;',
    ' float plume=env*(.62*fold*fold*2.+pow(fibre,3.)*2.6*smoothstep(.2,.75,fold+.15));',
    ' heat+=plume*1.05;core+=plume*plume*.3;',
    // lamp at the end of the plume
    ' vec2 lp=p-vec2(cx*0.+.235,.43);float lamp=.0035/(dot(lp,lp)+.0018);heat+=lamp*.45;core+=lamp*.25;',
    // a second ribbon from the left
    ' float ry=.13+.15*smoothstep(-.02,-.55,p.x)-.09*smoothstep(-.35,-.8,p.x)+.012*sin(p.x*9.+uT*.2);',
    ' float rb=(p.y-ry)/(.012+.055*smoothstep(-.02,-.42,p.x));float rib=exp(-rb*rb)*smoothstep(-.02,-.12,p.x)*smoothstep(-.85,-.4,p.x);',
    ' float rf=pow(vn(vec2(rb*5.+fold*2.,p.x*4.+t)),2.6)*2.1;heat+=rib*rf*.75;core+=rib*rf*rf*.12;',
    // distant windows and lamps along the horizon
    ' for(int i=0;i<16;i++){float k=float(i);float x=(hash(vec2(k,1.3))-.5)*asp*1.15;x+=sign(x)*.09;',
    '  vec2 o=p-vec2(x,-.03+.13*hash(vec2(k,5.1))*hash(vec2(k,2.)));o.x*=.75;o.y+=.18*o.x*A;',
    '  float g=.00011/(dot(o,o)+.00008);heat+=g*(.35+.5*hash(vec2(k,8.)));core+=g*.16;}',
    // wet asphalt
    ' float sheen=smoothstep(-.06,-.42,p.y)*exp(-pow(p.x/(.12+.34*-min(p.y,0.)),2.));heat+=sheen*.34*fbm(vec2(p.x*7.,p.y*42.));',
    ' vec3 em=cHot*.55*heat;em=mix(em,cHot*1.15,smoothstep(.45,1.1,heat));em=mix(em,cLight,smoothstep(.55,1.7,core+heat*.28));c+=em;',
    // two people, small
    ' vec2 m=p*vec2(1.,1.);float two=1.;for(int i=0;i<2;i++){float k=float(i)*2.-1.;vec2 z=m-vec2(k*.02,-.055);',
    '  float d=ell(z-vec2(-k*.003,.057),vec2(.0095,.012));d=smin(d,cap(z,vec2(0.,.03),vec2(k*.002,-.012),.013,.011),.008);',
    '  d=smin(d,cap(z,vec2(k*.002,-.01),vec2(k*.004+.004*k,-.082),.009,.004),.006);two=min(two,d);}',
    ' c=mix(c,cVoid*.45,ink(two,.0035));',
    ' gl_FragColor=vec4(finish(c/(1.+max(max(c.r,c.g),c.b)*.12),uv),1.);}'
  ].join('\n');

  // A dusk landscape seen from inside something that is leaving.
  SCENES.passage = [
    'float hill(float x,float s){return fbm(vec2(x*1.4+s,s*3.));}',
    'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-uFocus*uRes)/uRes.y;float asp=uRes.x/uRes.y;',
    ' float t=uT*(1.-.85*uStill)*uMotion;float A=amp();',
    ' vec2 k=vec2(p.x*.9+t*.004,p.y*2.6);float cl=fbm(k*1.6+fbm(k*2.+4.)*.9);',
    ' vec3 sky=mix(cField,cLight*1.06,smoothstep(.27,.56,cl)*.9+.16);',
    ' sky=mix(sky,mix(cLight,cHot,.2)*1.06,exp(-pow((p.y-.09)/.1,2.))*.85*smoothstep(.35,.7,cl));',
    ' sky*=mix(1.02,.74,smoothstep(.1,.6,p.y));vec3 c=sky;',
    // hills, far to near, each faster and more smeared
    ' float h1=-.015+.085*hill(p.x*.9+t*.006,2.)-.02;c=mix(c,mix(cField,cDeep,.42),smoothstep(.006,-.006,p.y-h1));',
    ' float h2=-.075+.12*hill(p.x*1.5+t*.02,7.);vec3 n2=mix(mix(cDeep,cHot,.07),cField,.3*fbm(vec2(p.x*3.+t*.06,p.y*60.)));c=mix(c,n2,smoothstep(.012,-.012,p.y-h2));',
    // near scrub, dragged sideways by the shutter
    ' float x3=p.x*2.4+t*.16;float tr=0.;for(int i=0;i<5;i++){float f=float(i)/4.-.5;tr+=fbm(vec2(x3+f*.22*A,p.y*3.+5.))*.2;}',
    ' float h3=-.19+.3*smoothstep(.42,.75,tr)+.05*tr;float near=smoothstep(.035,-.035,p.y-h3);',
    ' float comb=fbm(vec2(p.x*1.2+t*.5,p.y*70.));vec3 scrub=mix(cVoid,cDeep,.25+.8*comb);',
    ' scrub=mix(scrub,mix(cHot,cVoid,.45),.5*smoothstep(.42,.62,fbm(vec2(x3*.8,p.y*9.+2.))));c=mix(c,scrub,near*.95);',
    // ballast and rails converging on the focus
    ' vec2 g=p-vec2(-.02,-.17);if(g.y<0.){float z=-g.y;vec3 bal=mix(cVoid,cDeep,.35+.6*fbm(vec2(g.x/z*2.,1./z*.9+t*3.)));',
    '  float bed=smoothstep(.02,.1,z);c=mix(c,bal,bed*.8);float sl=g.x/z;',
    '  float s=0.;s+=smoothstep(.05,.0,abs(sl-.55)-.012);s+=smoothstep(.05,.0,abs(sl-1.35)-.014);s+=smoothstep(.05,0.,abs(sl-2.5)-.02)*.7;s+=smoothstep(.06,0.,abs(sl-3.5)-.024)*.6;',
    '  c=mix(c,mix(cField,cLight,.45),s*.6*smoothstep(.0,.12,z));}',
    // masts pass, wires hold
    ' float px=.16;float w=0.;for(int i=0;i<4;i++){float f=float(i);float dx=p.x-px;float yy=.168+.012*f+dx*(.16+.3*f)*step(0.,dx)+dx*(.05*f-.06)*step(dx,0.)+dx*dx*.12;w+=smoothstep(.002,.0005,abs(p.y-yy))*(dx<0.?.55:1.);}',
    ' float pole=smoothstep(.0052,.003,abs(p.x-px))*step(p.y,.2)*smoothstep(-.26,-.19,p.y);pole*=.55+.45*step(.35,fract(p.y*42.+abs(p.x-px)*60.));w=max(w,pole*1.3);',
    ' w=max(w,smoothstep(.003,.0012,abs(p.y-.176))*step(px-.12,p.x)*step(p.x,px+.05));w=max(w,smoothstep(.002,.0008,abs(p.y-.176+(px-p.x)*.55))*step(px-.12,p.x)*step(p.x,px));',
    ' c=mix(c,cVoid,min(w,1.)*.72);',
    ' float mx=mod(.95*asp-t*.045,1.5*asp)-.32*asp;float md=abs(p.x-mx);float mw=.0035+.007*A;',
    ' float mast=smoothstep(mw,mw*.35,md)*step(p.y,.2)*smoothstep(-.34,-.2,p.y);mast=max(mast,smoothstep(.0035,.001,abs(p.y-.172-.12*(p.x-mx)))*step(mx-.17,p.x)*step(p.x,mx));',
    ' c=mix(c,cVoid,mast*.8);',
    // window frame: a dark interior on the left with a curtain of reflections
    ' float e=uv.x*asp;float fw=min(.34,asp*.3);float inside=smoothstep(fw+.012,fw-.012,e);',
    ' float fold=.5+.5*sin(e*46.+sin(uv.y*2.)*.8);vec3 frame=mix(cVoid*.75,cVoid*1.5+cField*.1,fold*smoothstep(0.,fw,e)*.8);',
    ' float edge=smoothstep(.03,0.,abs(e-fw*.86))*.55+smoothstep(.012,0.,abs(e-fw*.6))*.18;frame+=cField*edge*(.45+.4*uv.y);',
    ' frame+=cHot*.05*smoothstep(fw*.5,0.,e);frame=mix(frame,sky,.07*smoothstep(0.,fw,e));',
    ' c=mix(c,frame,inside*.97);',
    ' c=mix(c,sky,.05);gl_FragColor=vec4(finish(c,uv),1.);}'
  ].join('\n');

  // Any photograph: directional smear outside the focus, duotone, hot double exposure.
  SCENES.photo = [
    'uniform sampler2D uTex;uniform float uTexA,uAngle,uRadius,uTone,uGhost;',
    'vec2 cover(vec2 uv){float a=uRes.x/uRes.y;vec2 s=a>uTexA?vec2(1.,uTexA/a):vec2(a/uTexA,1.);vec2 q=(uv-uFocus)*s;vec2 f=clamp(uFocus,s*uFocus,1.-s*(1.-uFocus));return q+f;}',
    'vec3 tx(vec2 u){return texture2D(uTex,clamp(u,.001,.999)).rgb;}',
    'float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}',
    'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=(gl_FragCoord.xy-uFocus*uRes)/uRes.y;float A=amp();',
    ' vec2 d=vec2(cos(uAngle),sin(uAngle));float out_=smoothstep(uRadius*.55,uRadius*1.7,length(p*vec2(1.25,.85)));',
    ' float wob=fbm(p*3.+uT*.05)-.5;float len=(.02+.2*out_)*out_*A+.004;',
    ' vec3 s=vec3(0.);float W=0.;float j=hash(gl_FragCoord.xy);',
    ' for(int i=0;i<24;i++){float f=(float(i)+j)/24.-.5;vec2 o=d*f*len+vec2(-d.y,d.x)*wob*f*f*len*1.6;vec3 x=tx(cover(uv+o*vec2(uRes.y/uRes.x,1.)));',
    // weight highlights: real long exposures are dominated by light, not by shadow
    '  float w=.35+pow(lum(x),2.)*2.6;s+=x*w;W+=w;}s/=W;',
    ' float l=smoothstep(.02,.95,lum(s));vec3 duo=mix(mix(cVoid,cDeep,smoothstep(0.,.28,l)),mix(cField,cLight,smoothstep(.45,1.,l)),smoothstep(.18,.62,l));',
    ' vec3 c=mix(s,duo,uTone);',
    ' if(uGhost>0.){float g=0.;for(int i=0;i<10;i++){float f=float(i)/9.;vec2 o=d*(.05+f*.11)*(.4+.6*A)+vec2(.012*sin(uT*.2+f*2.));',
    '   g+=lum(tx(cover(uv+o*vec2(uRes.y/uRes.x,1.))));}g=smoothstep(.12,.8,g/10.);',
    '  float m=smoothstep(uRadius*1.35,uRadius*.35,length((p-d*.05)*vec2(1.,.9)));c=mix(c,cHot*(.55+.75*g),m*uGhost*(.25+.75*g));}',
    ' gl_FragColor=vec4(finish(c,uv),1.);}'
  ].join('\n');

  var NAMES = ['void', 'deep', 'field', 'light', 'hot', 'ink'];
  var DEFAULTS = { void: '#10181c', deep: '#1f4a5e', field: '#3f8fb8', light: '#b7e2ea', hot: '#e4502a', ink: '#eef3c8' };
  var PIXELS = 520000; // The picture is blurred by design; full resolution would only burn battery.
  var FPS = 30;

  function rgb(v) {
    var m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(v.trim());
    if (!m) return null;
    var h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    var n = parseInt(h, 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function pair(v, d) {
    var a = String(v || '').trim().split(/[\s,]+/).map(Number);
    return a.length === 2 && isFinite(a[0]) && isFinite(a[1]) ? a : d;
  }
  function num(v, d) { return v === undefined || v === '' || !isFinite(+v) ? d : +v; }

  function mount(el, opts) {
    if (el.ethereal) return el.ethereal;
    opts = opts || {};
    var opt = function (k) { return opts[k] !== undefined ? opts[k] : el.dataset[k]; };
    var scene = opts.scene || el.dataset.ethereal || 'crowd';
    if (!SCENES[scene]) throw new Error('Ethereal: unknown scene "' + scene + '"');

    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    var noop = { still: function () {}, refresh: function () {}, destroy: function () { delete el.ethereal; }, supported: false };
    if (!gl) return (el.ethereal = noop); // The CSS gradient on .eth-scene stays visible.

    var calm = matchMedia('(prefers-reduced-motion: reduce)');
    var prog, loc, tex = null, texA = 1, ready = scene !== 'photo';
    var raf = 0, last = 0, clock = num(opt('time'), 40), still = 0, target = 0, onscreen = true, dead = false;

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Ethereal shader (' + scene + '): ' + gl.getShaderInfoLog(s));
      return s;
    }
    function build() {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, HEAD + '\n' + SCENES[scene]));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      loc = {};
      ['uRes', 'uFocus', 'uT', 'uStill', 'uMotion', 'uScale', 'uTexA', 'uAngle', 'uRadius', 'uTone', 'uGhost',
        'cVoid', 'cDeep', 'cField', 'cLight', 'cHot', 'cInk'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    }
    function size() {
      var w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return false;
      var k = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.sqrt(num(opt('pixels'), PIXELS) / (w * h)));
      cv.width = Math.max(1, Math.round(w * k));
      cv.height = Math.max(1, Math.round(h * k));
      gl.viewport(0, 0, cv.width, cv.height);
      return true;
    }
    function uniforms() {
      var css = getComputedStyle(el);
      NAMES.forEach(function (n) {
        var c = rgb(css.getPropertyValue('--eth-' + n)) || rgb(DEFAULTS[n]);
        gl.uniform3fv(loc['c' + n[0].toUpperCase() + n.slice(1)], c);
      });
      var f = pair(opt('focus'), [0.5, 0.5]);
      if (el.clientHeight > el.clientWidth) f = pair(opt('focusNarrow'), f);
      gl.uniform2f(loc.uRes, cv.width, cv.height);
      gl.uniform2f(loc.uFocus, f[0], 1 - f[1]);
      gl.uniform1f(loc.uMotion, Math.max(0, Math.min(2, num(opt('motion'), 1))));
      gl.uniform1f(loc.uScale, num(opt('scale'), 1));
      gl.uniform1f(loc.uTexA, texA);
      gl.uniform1f(loc.uAngle, num(opt('angle'), 20) * Math.PI / 180);
      gl.uniform1f(loc.uRadius, num(opt('radius'), 0.3));
      gl.uniform1f(loc.uTone, num(opt('tone'), 0.8));
      gl.uniform1f(loc.uGhost, num(opt('ghost'), 0.5));
    }
    function draw() {
      if (!ready || gl.isContextLost() || !cv.width) return;
      gl.uniform1f(loc.uT, clock);
      gl.uniform1f(loc.uStill, still);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!cv.parentNode) el.appendChild(cv);
      el.setAttribute('data-ethereal-ready', '');
    }
    function frame(now) {
      raf = 0;
      if (dead) return;
      var dt = Math.min(0.1, (now - last) / 1000);
      if (dt >= 1 / FPS - 0.004) {
        last = now;
        still += (target - still) * Math.min(1, dt * 1.6);
        clock += dt * (1 - 0.75 * still);
        draw();
      }
      loop();
    }
    function loop() {
      if (raf || dead || !onscreen || document.hidden || calm.matches || !ready) return;
      raf = requestAnimationFrame(frame);
    }
    function refresh() {
      if (dead || !size()) return;
      uniforms();
      draw();
      loop();
    }
    function upload(img) {
      texA = img.naturalWidth / img.naturalHeight;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      ready = true;
      refresh();
    }

    build();
    var image = null;
    if (scene === 'photo') {
      image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = function () {
        // A tainted or unreadable image must not take the page down: leave the gradient.
        try { if (!dead) upload(image); } catch (e) { console.warn('Ethereal: ' + e.message); }
      };
      image.onerror = function () { console.warn('Ethereal: could not load ' + opt('src') + ' (it needs the same origin or CORS)'); };
      image.src = opt('src') || '';
    }

    var ro = new ResizeObserver(refresh);
    var io = new IntersectionObserver(function (e) { onscreen = e[e.length - 1].isIntersecting; loop(); });
    var wake = function () { last = performance.now(); loop(); };
    ro.observe(el);
    io.observe(el);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
    cv.addEventListener('webglcontextrestored', function () { build(); if (image && image.complete && image.naturalWidth) upload(image); else refresh(); });

    return (el.ethereal = {
      supported: true,
      canvas: cv,
      still: function (v) {
        target = Math.max(0, Math.min(1, +v || 0));
        if (calm.matches) { still = target; draw(); } else loop();
      },
      refresh: refresh,
      destroy: function () {
        dead = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener('visibilitychange', wake);
        calm.removeEventListener('change', wake);
        var x = gl.getExtension('WEBGL_lose_context');
        if (x) x.loseContext();
        cv.remove();
        el.removeAttribute('data-ethereal-ready');
        delete el.ethereal;
      }
    });
  }

  function auto() { document.querySelectorAll('[data-ethereal]').forEach(function (el) { mount(el); }); }

  root.Ethereal = { mount: mount, scenes: Object.keys(SCENES) };
  if (typeof document === 'undefined') return; // imported during server rendering
  auto(); // whatever is parsed already, so an inline script right after this one can use el.ethereal
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
})(typeof window !== 'undefined' ? window : globalThis);
