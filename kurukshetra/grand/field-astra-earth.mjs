// Damage and contact marks use the same height field as the legions.
// The inscribed ellipse aligns with the direction of a grazing impact.
export const earthVertex = `
  attribute vec4 origin, colorFade, params;
  varying vec2 uvw;
  varying vec4 paint, dial;
  void main(){
    uvw=position.xy;
    vec2 offset=uvw*origin.w*vec2(params.y,1.);
    float a=params.x;
    vec2 foot=origin.xz+mat2(cos(a),-sin(a),sin(a),cos(a))*offset;
    vec4 ground=vec4(foot.x,surfaceHeight(foot)+.056,foot.y,1.);
    gl_Position=projectionMatrix*viewMatrix*ground;
    float lift=min(.16,min(.012*origin.w,max(.0,gl_Position.w*.053)));
    gl_Position.z+=projectionMatrix[3][2]*lift/max(.02,gl_Position.w-lift);
    paint=colorFade;
    dial=params;
  }
`;

export const earthFragment = `
  varying vec2 uvw;
  varying vec4 paint,dial;
  void main(){
    float r=length(uvw);
    if(r>1.) discard;
    if(dial.w<0.) {
      float penumbra=1.-smoothstep(.04,1.,r);
      gl_FragColor=vec4(.014,.007,.005,paint.a*penumbra);
      return;
    }
    vec2 n=uvw/max(.0001,r);
    float age=dial.z;
    float noise=wisp(4.1*uvw+dial.w);
    float chips=grain(51.*uvw+noise);
    float seams=wisp(13.*uvw+noise*n*.82+dial.w);
    float claws=grain(n*18.+r*1.79+dial.w);
    float pit=r-.71+.49*(noise-.5)+.17*(chips-.41)+.21*(claws-.39);
    float cracks=min(abs(seams-.512),abs(claws*.81+noise*.19-.47));
    float hot=exp(-age*(1.46+.51*noise));
    float fractures=pow(1.-min(1.,2.*cracks),26.);
    float light=hot*(.29+.76*seams+.78*fractures+.48*chips*chips);
    vec3 embers=paint.rgb*light*light+vec3(1.,.51,.083)*pow(light,4.)*.37;
    vec3 charred=vec3(.086,.049,.032)*(.16+.79*seams+.71*chips);
    vec3 lip=vec3(.38,.29,.17)*max(.0,dot(n,vec2(.28,-.48)))*exp(-14.*abs(pit));
    float alpha=1.-smoothstep(-.23,.21,pit);
    gl_FragColor=vec4(charred+lip+embers,alpha*paint.a*(1.-smoothstep(.79,.97,r)));
  }
`;

// A warped shell surrounds each rising column of incandescent gas.
// The flanks roll inwards, cool to smoke, and tear away at the top.
export const fireVertex = `
  attribute vec4 origin,colorFade,params;
  varying vec4 paint,plume;
  varying vec3 local;
  void main(){
    float h=position.y+.5, age=params.w;
    vec2 lean=params.yz;
    float angle=uv.x*6.2831853;
    float a=angle+.61*h+.2*age;
    vec2 rim=vec2(sin(a),cos(a));
    float wave=.16*sin(angle*5.+3.*h-age*5.)+.08*cos(angle*11.-h*14.+age*3.);
    float f=.72+.41*sin(h*5.3)+.16*sin(h*11.3-age*6.)+wave;
    vec2 wind=h*(.49*vec2(sin(7.*h+age*2.),cos(5.*h-age*2.))+lean);
    vec2 d=origin.w*(rim*f+wind);
    vec3 p=origin.xyz+vec3(d.x,params.x*h*(.91+.28*wave),d.y);
    local=vec3(rim.x,h,rim.y);
    plume=params;
    paint=colorFade;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    vec2 eye=normalize(cameraPosition.xz-p.xz+vec2(.0001));
    float limb=smoothstep(.012,.62,abs(dot(eye,rim)));
    paint.a*=smoothstep(.36,2.,gl_Position.w/max(.001,origin.w))*(.23+.77*limb);
  }
`;
export const fireFragment = `
  varying vec4 paint,plume;
  varying vec3 local;
  void main(){
    float t=plume.w,h=local.y;
    vec2 p=vec2(2.11*local.x+1.18*local.z,2.07*h-2.7*t);
    float fold=wisp(p+.41*local.z);
    float roll=wisp(p*1.7+fold*2.71+local.x*1.27);
    float grainy=grain(p*6.3+roll*2.93);
    float q=roll*.72+.17*fold+.11*grainy;
    float end=h+.79*(.54-q);
    float opacity=smoothstep(.0,.044,h)*(1.-smoothstep(.27,.96,end));
    opacity*=smoothstep(.13,.61,q+.19*(1.-h));
    float belly=1.-smoothstep(.11,.84,h);
    float flame=clamp(q*1.57+belly*.67-.41,0.,1.);
    float vapor=pow(max(.0,flame),3.);
    vec3 coal=vec3(.058,.036,.029)*(.42+q+.64*h);
    vec3 heat=mix(coal,paint.rgb,smoothstep(.27,.86,flame));
    vec3 fire=heat*(.34+vapor)+vec3(1.,.72,.24)*vapor*vapor*.97;
    gl_FragColor=vec4(fire,paint.a*opacity*(.47+.51*smoothstep(.22,.64,q))*faceClearance());
  }
`;
