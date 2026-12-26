const { Cam, fit, facing, proj, prism, circ, rings, solid, put, spring, stepS,
  mk, register, pointer, disposer, clamp, seg } = HL;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, .5, 1.86);
  fit(C, [[-58,-58,-5],[58,58,-5],[-58,58,0],[58,-58,0],[0,0,124]],200,166);
  const P = proj(C), front = facing(C);
  const city = mk("g", {}, svg);
  function block(x,y,w,d,h,b,r,parent=city) {
    const [rim,inset] = rings(x-w/2,y-d/2,x+w/2,y+d/2,r,1);
    put(solid(parent),prism(P,front,rim,inset,b,h));
  }
  block(0,0,116,116,0,-6,9);
  const towers = [];
  function building(x,y,w,d,h) {
    const g = mk("g", {}, city);
    const [rim,inner] = rings(x-w/2,y-d/2,x+w/2,y+d/2,2,1.3);
    const body = solid(g), floors = mk("path",{class:"nf"},g);
    const sp = spring(h,{eps:.04});
    function draw() {
      const z=sp.x;
      put(body,prism(P,front,rim,inner,0,z));
      const rows = Math.max(1,Math.floor(h/7));
      let lines="";
      for(let n=1;n<=rows;n++){
        const f=z*n/(rows+1);
        for(let i=3;i<w-2;i+=5) lines+=seg(P(x-w/2+i,y+d/2,f),P(x-w/2+i+2,y+d/2,f));
        for(let i=3;i<d-2;i+=5) lines+=seg(P(x+w/2,y-d/2+i,f),P(x+w/2,y-d/2+i+2,f));
      }
      floors.setAttribute("d",lines);
    }
    draw();
    towers.push({sp,h,draw,body,cx:P(x,y,0)[0]});
  }
  building(-38,-35,26,28,30);
  building(-38,-5,26,24,42);
  building(-8,-36,23,26,22);
  building(-38,30,26,33,20);
  function cylinder(radius,b,h) {
    const el=solid(city);
    put(el,prism(P,front,circ(radius,48),circ(radius-.7,48),b,h));
    return el;
  }
  cylinder(14,0,6);
  cylinder(6,6,75);
  cylinder(10,74,78);
  const sphere=mk("path",{d:"M"+(P(0,0,86)[0]-27.9)+" "+P(0,0,86)[1]+"a27.9 27.9 0 1 0 55.8 0a27.9 27.9 0 1 0 -55.8 0",class:"sil hi"},city);
  for(const z of [80,85,90]) cylinder(Math.sqrt(225-(86-z)**2),z,z+1);
  cylinder(5,100,106);
  cylinder(2,106,129);
  building(29,-34,32,28,34);
  building(35,-5,24,22,18);
  building(-5,35,25,25,26);
  building(30,32,33,30,12);
  const loop=register(stage,dt=>{
    let busy=false;
    for(const a of towers) { if(stepS(a.sp,dt)) busy=true; a.draw(); }
    return busy;
  });
  bag.add(loop.unregister);
  let hover=null;
  function aim(x){
    hover=x;
    let nearest=null;
    for(const a of towers){
      const dist=x===null?200:Math.abs(a.cx-x);
      if(x!==null && (!nearest||dist<Math.abs(nearest.cx-x))) nearest=a;
      a.sp.t=a.h+value*clamp(1-dist/110,0,1);
    }
    for(const a of towers) a.body.sil.classList.toggle("hi",a===nearest);
    sphere.classList.toggle("hi",!nearest);
    read.textContent=nearest?"block "+(towers.indexOf(nearest)+1):"rest";
    loop.wake();
  }
  bag.add(pointer(stage,{move:p=>aim(p[0]), leave:()=>aim(null)}));
  bag.add(()=>svg.replaceChildren());
  return {set(v){value=v;aim(hover)},destroy:bag.dispose};
}
hairline({
  name:"berlin",
  means:"A Berlin neighbourhood rises under the pointer around the Fernsehturm.",
  rules:[1,3,5,7],
  range:[12,29,37],
  tour:[[111,190],[194,205],[285,175],null],
  mount,
});
