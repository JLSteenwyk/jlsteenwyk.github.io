// The four plates are drawn directly in dots, in a 700 × 680 coordinate system.
(() => {
  const board = document.querySelector('figure canvas');
  let pen = board.getContext('2d');
  if (!pen) { board.closest('figure').hidden = true; return; }
  const {sin, cos, PI, sqrt, abs, pow} = Math;
  const tau = 2*PI;
  const ink = ['#36607c','#417493','#578fab','#69a4bf','#7eb8d1','#90c5dc',
    '#a5d3e7','#bddfee','#d5ecf6','#e3f4fa','#f5f8f4','#fffdf4'];
  const clamp = x => Math.min(1, Math.max(0,x));
  let seed;
  const random = () => (seed = (1664525*seed+1013904223)>>>0)/4294967296;
  const jitter = () => random() + random() - 1;
  function dot(x,y,size,light) {
    if (size<.15) return;
    pen.fillStyle = ink[Math.round(clamp(light)*11)];
    pen.beginPath();
    pen.arc(x,y,size,0,tau);
    pen.fill();
  }
  function clear(path) {
    pen.globalCompositeOperation = 'destination-out';
    pen.fill(path);
    pen.globalCompositeOperation = 'source-over';
  }
  function mushroom(cx,cy,r,dip,h,angle,bx,by,width,phase) {
    const c=cos(angle), s=sin(angle);
    const baseX=(bx-cx)*c+(by-cy)*s, baseY=-(bx-cx)*s+(by-cy)*c;
    pen.save();
    pen.translate(cx,cy);
    pen.rotate(angle);
    // A slightly curled, fluted lip. All the lamellae end on this curve.
    function edge(a) {
      const ripple=.025*sin(4*a+phase)+.016*cos(7*a+1)+.004*cos(21*a);
      return [r*cos(a)*(1+ripple), r*(dip*sin(a)+ripple+.006*sin(47*a)+.003*cos(75*a))];
    }
    function crown(x) {
      const t=x/r;
      return -h*pow(Math.max(0,1-t*t),.64)*(1+.038*sin(t*5+phase)+.044*cos(t*4)+.012*sin(t*13));
    }
    const top=new Path2D(), underside=new Path2D();
    for (let x=-r;x<=r;x++) top.lineTo(x,crown(x));
    for (let n=0;n<=720;n++) {
      const a=n*tau/720;
      underside.lineTo(...edge(a));
      if (n<=360) top.lineTo(...edge(a));
    }
    clear(top);
    const gap=2.96, step=gap*Math.SQRT1_2;
    // Use a 45 degree screen on the dome, with the light coming from the left.
    for(let i=Math.floor(-1.4*h/step);i<r*dip/step;i++) {
      for(let j=-(Math.ceil(r/step)*2)+(i&1);j<=r/step;j+=2) {
        const x=j*step, y=i*step, t=x/r, high=crown(x);
        if (abs(t)>=1||y<high||y>0) continue;
        const f=(y-high)/-high, u=Math.atan2(x, y+h*1.3);
        const rib=sin(81*u+phase+1.1*sin(9*u)+f*.7);
        const l=.65-.29*t-.21*f+.10*cos(11*u)+.07*cos(21*u)+.09*rib+.22*jitter()+.11*pow(1-f,6);
        dot(x+.25*jitter(),y+.25*jitter(),.48+1.08*clamp(l)+.21*jitter(),l);
      }
    }
    clear(underside);
    // Rounded, branching gills, brighter at the outer edge.
    const count=2*Math.round(r*.43);
    for(let n=0;n<count;n++) {
      const a=tau*(n+.1*jitter())/count;
      const [x,y]=edge(a);
      const start=n%2===0?.075+random()*.12:.37+random()*.35;
      const length=Math.hypot(x,y);
      const value=.56+.28*random()-.18*cos(a)-.09*sin(9*a);
      const bow=.067+.018*sin(3*a);
      for(let t=1;t>=start;t-=2.74/length) {
        const xx=x*t+sin(PI*t)*r*.013*sin(a*2+phase);
        const yy=y*t+r*bow*sin(t*PI)*(.92+.18*sin(a)) - .031*r*(1-t);
        const light=value*(.21+.9*t)+.12*jitter();
        dot(xx+.24*jitter(),yy+.24*jitter(),.48+light*.93,light);
        if(t>.52) dot(xx,yy-2.2,.63*light+.14,light*.68);
      }
    }
    for (let n=0;n<r*2.1;n++) {
      const a=n*tau/(r*2.1), [x,y]=edge(a);
      dot(x,y,1.28+.23*jitter(),.87+.14*jitter()-.1*cos(a));
      dot(x,y-2.18,.9+.3*jitter(),.68+.17*jitter());
    }
    // Project the stem along a bent centre line. Maintain the vertical grain.
    function stem(t,u) {
      const w=width*(.74+.53*pow(1-t,6)+.33*t*t+.035*sin(13*t));
      return [baseX*t*t+width*.6*sin(tau*t)+u*w,baseY*t - .02*r + width*.33*(1-u*u)*(1-t)];
    }
    const stalk=new Path2D();
    for(let n=0;n<=100;n++) stalk.lineTo(...stem(n/100,-1));
    for(let n=100;n>=0;n--) stalk.lineTo(...stem(n/100,1));
    clear(stalk);
    for(let n=0;n<=width*.79;n++) {
      const u=n/(width*.79)*2-1, stripe=.14*jitter();
      for(let t=random()*2/baseY;t<=1.1;t+=2.94/baseY){
        const end=clamp((t-.82)*4);
        const [x,y]=stem(t,u+.03*sin(15*t+n));
        const v=(.54-.28*u+.18*cos(4*u+1)+stripe+.09*sin(11*t)+.14*jitter())*
          (.32+.68*clamp(t*4.5))*(1-end*.8);
        dot(x+jitter()*(.7+23*end**3),y+jitter()*(.48+17*end**3),.42+v*1.16,v);
      }
    }
    pen.restore();
  }

  function fungi() {
    for(let i=0;i<960;i++) {
      const a=random()*tau, rad=110+random()*226;
      const x=350+cos(a)*rad, y=335+sin(a)*rad*.93;
      dot(x,y,.33+1.14*random()**3,.03+random()**3*.72);
    }
    mushroom(407,211,237,.395,159,.29,334,606,32,.72);
    mushroom(175,368,145,.234,124,-.47,310,602,23,2.44);
    mushroom(513,470,117,.25,96,.53,365,610,18,4.5);
    for(let i=0;i<2400;i++){
      const stretch=random()**2;
      dot(345+(51+229*stretch)*jitter(),603+38*jitter()-stretch*50*random(),
        .45+random()*.86,random()*.7*(1-stretch));
    }
  }
  function draw(plate, target=board) {
    pen = target.getContext('2d');
    seed=917;
    const scale = target.width / 700;
    pen.setTransform(scale,0,0,scale,0,0);
    pen.clearRect(0,0,700,680);
    plate();
  }

  function helix() {
    pen.save();
    pen.translate(350,340);
    pen.rotate(.77);
    const turn = Math.PI/157;
    // Project helical ribbons and their crossbars in depth order.
    let cloud=[];
    for(let y=-354;y<=354;y+=2.65) {
      const a=turn*y;
      for (const side of [-1,1]) {
        for(let k=-9;k<=9;k++) {
          const t=k/9, radius=110+6*cos(t*PI/2);
          const x=side*radius*cos(a), z=side*radius*sin(a);
          const value=clamp(.52+z*.0028-.14*t+.16*cos(4*t)+.12*jitter());
          cloud.push([x,y+2.75*k,z,value,1.0+.58*value]);
        }
      }
    }
    for(let y=-340;y<=340;y+=17) {
      const a=y*turn;
      for(let r=-108;r<=108;r+=2.86) {
        for(let k=-1;k<=1;k++) {
          const x=r*cos(a),z=r*sin(a);
          cloud.push([x,y+k*2.95,z,.42+.0026*z-.17*k+.12*jitter(),1.28]);
        }
      }
    }
    cloud.sort((a,b)=>a[2]-b[2]);
    for (const [x,y,z,l,size] of cloud) {
      const f=clamp((382-abs(y))/55), scatter=(1-f)**2;
      dot(x+jitter()*(.38+34*scatter), y+jitter()*(.38+20*scatter),size*(1+.07*jitter())*(.4+.6*f),l*f);
    }
    for(let i=0;i<1650;i++) {
      const y=jitter()*350;
      dot((random()<.5?-1:1)*110*cos(y*turn)+jitter()*130,y,.4+random()**2,random()*.52);
    }
    pen.restore();
  }

  function tree() {
    pen.save();
    pen.translate(350,340);
    const at=(a,r,v,w)=>dot(r*cos(a),r*sin(a),w,v);
    // A radial cladogram. Distances and branching are illustrative.
    function branch(a,b,r,depth) {
      const mid=(a+b)/2, split=a+(b-a)*(.37+random()*.26);
      const brightness=.48+.22*sin(mid*3)+random()*.25;
      const tip=depth===0||b-a<.027;
      const end=tip?267+random()*20:r+(257-r)/(depth+1)*(.5+random()*.86);
      for(let x=r;x<end;x+=3.18) at(mid,x,brightness,.91+.47*brightness);
      if(tip) {
        at(mid,end,1,1.95);
        for(let x=end+6;x<=298;x+=3.4) at(mid,x,brightness*.67,.89);
        return;
      }
      const lo=(a+split)/2, hi=(b+split)/2;
      for(let t=lo;t<hi;t+=3.14/end) at(t,end,brightness,1.18);
      at(mid,end,.89,2.0);
      branch(a,split,end,depth-1);
      branch(split,b,end,depth-1);
    }
    for (let n=0;n<6;n++) branch(n*tau/6,(n+1)*tau/6,4,6);
    for(let i=0;i<610;i++) {
      const a=tau*i/610;
      for(let k=0;k<6;k++) at(a,302+3.3*k,.52+.36*cos(a*7)+.1*jitter(),1.22-.064*k);
    }
    pen.restore();
  }

  function network() {
    // Each layer sits on a tilted plane. A bundle of dotted curves joins each
    // pair of neurons, with a smaller, brighter core travelling through it.
    const layers = [4,6,7,5,3].map((count,i) => Array.from({length:count},(_,n)=>{
      const d=n-(count-1)/2;
      return {x:350+(i-2)*132+d*16,y:340-(i-2)*51+d*88,
        r:25+4*cos(i*3+d*1.5)+i*1.2, light:.82+random()*.18};
    }));
    for (const [i, layer] of layers.entries()) {
      if(!i) continue;
      for(const a of layers[i-1]) for(const b of layer) {
        const light=random()**2;
        const dx=b.x-a.x, dy=b.y-a.y;
        const steps=Math.ceil(Math.hypot(dx,dy)/3.65);
        for(let k=-2;k<=2;k++) {
          const offset=k*2.2;
          for(let s=random();s<steps;s++) {
            const t=s/steps, f=t*t*(3-2*t);
            const l=(.19+.66*light)*(1.12-abs(k)*.44)+.13*jitter();
            const x=a.x+dx*t+offset*sin(t*PI)+.25*jitter();
            const y=a.y+dy*(.91*f+.09*t)+offset*sin(t*PI)+.25*jitter();
            dot(x,y,.46+.91*l,l);
          }
        }
      }
    }
    for(const {x,y,r,light} of layers.flat()) {
      const path = new Path2D();
      path.arc(x,y,r+2,0,tau);
      clear(path);
      // Screen the spheres on a diagonal grid under a northwest light.
      const step=1.77;
      for(let u=-20;u<=20;u++) for(let v=-20;v<=20;v++) {
        const dx=(u+v)*step,dy=(u-v)*step;
        const d=(dx*dx+dy*dy)/(r*r);
        if(d>1) continue;
        const z=sqrt(1-d);
        const l=clamp((.24+.51*z-.44*dx/r-.5*dy/r+.58*d**7+.12*jitter())*light);
        dot(x+dx,y+dy,.46+.9*l,l);
      }
      for(let s=0;s<2*tau*r;s+=4.6) {
        const a=s/(2*r);
        dot(x+r*cos(a),y+r*sin(a),.86,.64-.25*sin(a));
      }
      for(let j=0;j<76;j++){
        const a=random()*tau, dist=r+3+random()**2*33;
        dot(x+dist*cos(a),y+dist*sin(a),.32+.68*random(),.05+.4*random());
      }
    }
  }

  const plates = [
    [network, 'Neural network', 'Five layers of neurons linked by sweeping bundles of light, illustrating artificial intelligence'],
    [fungi, 'Fungi', 'Three mushrooms with fluted gills and a dusting of spores, drawn in points of light'],
    [helix, 'DNA', 'A double helix of dots winding from the bottom left to the top right'],
    [tree, 'Phylogeny', 'An illustrative circular tree of evolutionary relationships']
  ];
  const figure = board.closest('figure');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  select(0, false);
  function select(step, animate=true) {
    index = (index + step + plates.length) % plates.length;
    const [render, title, alt] = plates[index];
    draw(render);
    board.setAttribute('aria-label', alt);
    figure.querySelector('.number').textContent = 'Fig. 0' + (index+1);
    figure.querySelector('.name').textContent = title;
    if (animate && !reduced.matches) {
      board.getAnimations().forEach(animation=>animation.cancel());
      board.animate([{opacity:.15, scale:'.97'}, {opacity:1, scale:'1'}],
        {duration:420, easing:'cubic-bezier(.22,.7,.28,1)'});
    }
  }
  window.illustrations = {
    render(target, i) { draw(plates[i][0],target); },
    show(i) { select(i - index, false); }
  };
  figure.querySelector('.next').onclick = () => select(1);
  figure.querySelector('.prev').onclick = () => select(-1);
  figure.addEventListener('keydown', event => {
    if (event.key==='ArrowLeft'||event.key==='ArrowRight') {
      event.preventDefault();
      select(event.key==='ArrowRight'?1:-1);
    }
  });
  let start;
  board.addEventListener('pointerdown', e => {
    start = e.clientX;
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointerup', e => {
    if (Math.abs(start-e.clientX)>45) select(start>e.clientX?1:-1);
    start=undefined;
  });
  board.addEventListener('pointercancel', () => {start=undefined;});
})();
