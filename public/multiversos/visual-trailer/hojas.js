export const preamble='#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp samplerCube;\nprecision highp sampler2DShadow;\n';
export const hojasVert=`
in vec3 in_petal;
uniform mat4 model,vp,lightVP;
uniform float clock,petWidth,petArtic[20],petPhi[20],petSeed[20];
out vec3 W,N;out vec2 uv;out float pet;out vec4 shadowCoord;
vec3 position(int j,float u,float v){
  float g=j<9?0.:(j<16?1.:2.);
  float swirl=g<.5?.86:(g<1.5?.99:1.10),reach=g<.5?1.73:(g<1.5?1.29:.89);
  float breadth=g<.5?.83:(g<1.5?.65:.45),base=g<.5?-.28:(g<1.5?-.03:.19),rise=g<.5?.43:(g<1.5?.65:.79);
  float a=petPhi[j],s=petSeed[j],pe=petArtic[j];v*=petWidth;
  float mid=pow(max(sin(3.14159265*u),0.),.70);
  float ang=a+swirl*u+.18*sin(3.14159265*u)+.066*sin(clock*.38+a)+pe*(.18+.45*u);
  float rad=.045+pow(u,.87)*reach*(.91+.18*s)-.092*v*v*mid;
  float side=v*breadth*(.015+.95*mid+.10*u)*(1.+.045*sin(7.*u+3.*s))+.13*sin(2.8*u+.38)*u;
  float z=base+rise*sin(3.14159265*u*.87)+(.35+.13*s)*u*u*u+(-.31+.71*v*v+.19*v)*mid;
  z+=.080*sin(7.5*v+3.1*u+.6*s)*mid*u+.082*sin(clock*.55+a+v)*u*u;
  z+=pe*(.10+.47*pow(u,1.4))+.05*sin(17.*v+2.*u)*u*u;
  return vec3(cos(ang)*rad-sin(ang)*side,sin(ang)*rad+cos(ang)*side,z)*(.60+.40*petWidth);
}
void main(){
 int j=int(in_petal.z+.5);float u=in_petal.x,v=in_petal.y;
 W=(model*vec4(position(j,u,v),1.)).xyz;gl_Position=vp*vec4(W,1.);
 #ifndef DEPTH
 vec3 du=position(j,min(.999,u+.998/41.),v)-position(j,max(.001,u-.998/41.),v);
 vec3 dv=position(j,u,min(1.,v+2./31.))-position(j,u,max(-1.,v-2./31.));
 N=normalize(mat3(model)*cross(du,dv));uv=in_petal.xy;pet=in_petal.z;shadowCoord=lightVP*vec4(W,1.);
 #endif
}`;
export const finalFrag=preamble+`
in vec2 uv;out vec4 color;uniform sampler2D inputTex,bloomTex,grainTex;uniform float clock;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec3 c=texture(inputTex,uv).rgb+texture(bloomTex,uv).rgb*.29;
 c=pow(aces(c*1.12),vec3(.454545));
 c+=(texture(grainTex,gl_FragCoord.xy/128.+vec2(fract(clock*.71),fract(clock*.93))).r-.5)*.007;
 color=vec4(clamp(c,0.,1.),1.);
}`;
