// Native pixel materials for the approved third load study. Paint once from
// hero-v04, then use the separate limb, clothing and prop textures on the rig.
export function materials(original){
  const W=114,H=202;
  const layers=[];
  function surface(w=W,h=H){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;return ctx;
  }
  let g;
  function layer(name){g=surface();layers.push({name,canvas:g.canvas});return g}
  const box=(c,x,y,w,h)=>{g.fillStyle='#'+c;g.fillRect(x,y,w,h)};
  function poly(c,v){
    const a=v.split(' ').map(pair=>pair.split(',').map(Number));
    for(let y=Math.min(...a.map(p=>p[1]));y<Math.max(...a.map(p=>p[1]));y++){
      const xs=[];
      for(let i=0;i<a.length;i++){
        const [x0,y0]=a[i],[x1,y1]=a[(i+1)%a.length];
        if((y0>y)!==(y1>y))xs.push(Math.round(x0+(x1-x0)*(y+.5-y0)/(y1-y0)));
      }
      xs.sort((a,b)=>a-b);
      for(let j=0;j<xs.length;j+=2)box(c,xs[j],y,xs[j+1]-xs[j],1);
    }
  }
  // A single boot last, articulated at the ball of the foot by the renderer.
  function boot(x,y){
    const part=(ink,points)=>poly(ink,points.map(([u,h])=>[x+u,y-h].join(',')).join(' '));
    part('15171e',[[0,2],[0,5],[2,7],[6,7],[10,10],[10,17],[20,17],[20,8],[21,5],[21,0],[15,0],[13,1],[10,1],[8,0],[1,0]]);
    part('30282a',[[1,4],[3,6],[7,6],[11,10],[11,14],[18,14],[19,6],[17,4]]);
    part('433535',[[2,5],[4,6],[7,6],[11,11],[13,10],[13,7],[9,5]]);
    part('715544',[[1,5],[2,7],[6,7],[10,10],[11,9],[7,6],[4,5]]);
    part('25212a',[[14,5],[15,9],[19,9],[20,5]]);
    part('100f17',[[0,3],[7,3],[13,4],[21,3],[21,0],[15,0],[13,1],[10,1],[8,0],[1,0]]);
    part('453b36',[[1,4],[8,4],[14,5],[21,4],[20,3],[13,3],[5,3],[1,3]]);
    part('8c7660',[[10,9],[11,10],[14,9],[13,8]]);
    box('d7b680',x+2,y-7,3,1);box('82705a',x+1,y-6,2,1);
    box('292327',x+1,y-2,4,1);
  }
  layer('01 Far boot - sole planted');
  boot(28,188);
  layer('02 Far trouser - support');
  poly('192029','38,98 65,100 55,124 48,144 50,150 48,160 50,175 43,178 36,175 36,165 33,146 34,135 37,125');
  poly('29342e','41,104 55,108 50,125 46,134 46,139 37,146 34,140');
  poly('45523a','39,111 45,116 42,122 40,134 35,141');
  poly('627048','38,119 40,122 36,138 34,141');
  box('b2ae61',36,126,1,5);box('e5d47b',34,137,1,3);
  poly('2e3933','34,142 39,144 46,143 41,147 43,153 41,164 44,172 37,171 36,158');
  poly('435338','35,147 38,148 39,159 36,157');
  box('83834e',35,148,1,6);box('d5be72',36,158,1,4);
  poly('151a23','37,171 43,169 49,165 48,172 42,174');box('566044',36,173,4,2);
  box('78825c',36,172,3,1);box('2d3532',44,175,5,1);box('c8aa67',36,173,1,2);
  layer('03 Pelvis');
  poly('1b2329','38,95 72,95 72,111 56,122 49,119 40,111');
  poly('27302e','42,104 63,106 50,111 42,108');
  layer('04 Near boot');
  boot(71,193);
  layer('05 Near trouser - unloading');
  poly('151c22','54,101 72,104 73,120 71,132 73,143 81,154 84,164 90,176 80,182 75,176 70,164 61,151 57,144 56,130 53,125');
  poly('273633','54,105 70,106 68,125 66,135 70,141 65,145 58,142 57,128');
  poly('364435','57,110 65,110 64,123 61,135 64,138 58,137 56,124');
  poly('515d42','58,117 61,114 60,123 58,128');box('3c4e39',57,129,2,5);
  poly('1c262a','60,142 70,135 71,143 67,144 74,149 67,152');
  poly('2a3631','58,140 66,142 72,149 79,161 85,174 79,178 72,164 65,155 61,149');
  poly('445139','59,143 64,145 63,148 71,156 72,162 65,155');
  poly('536044','65,156 68,158 76,173 73,167');box('8e9054',72,167,2,2);
  poly('181f22','74,169 84,164 84,167 79,171 88,174 82,179 77,177');
  box('505340',79,178,4,1);
  function sample(name,clip,x=0,y=0){
    layer(name);g.save();g.translate(x-3,y);g.clip(new Path2D(clip));g.drawImage(original,17,11);g.restore();
  }
  sample('06 Jacket and raised collar','M46 38H76L82 48 72 75 75 98 68 106H51L39 101V79L34 69 40 49Z');
  sample('07 Carry sleeve','M47 40L42 55 39 79 35 90 32 95H23V56Z',-1,1);
  sample('08 Face and hair','M43 12L59 8 70 11 73 37 55 44 43 39Z',-1,0);
  sample('09 Bent sleeve and belt hand','M70 44L100 51 105 84 83 97 67 95 63 88 69 82V69L68 62Z');
  sample('10 Belt unit','M61 88H80L86 99V118H63Z');
  layer('11 Case and handle');g.translate(-3,0);
  poly('27292c','19,106 23,98 33,96 35,104 32,104 31,99 24,101 22,106');
  // Original metal, with its bright left corner and dark recessed latch.
  g.save();g.translate(13,14);g.clip(new Path2D('M1 98L4 92 10 89 22 89 22 109 20 113 16 112 16 109 4 107 1 104Z'));
  g.drawImage(original,0,0);g.restore();
  box('30363a',21,100,2,4);box('272f37',32,101,2,3);
  layer('12 Glove - fingers over handle');g.translate(-3,0);
  poly('171c22','27,89 34,90 31,94 32,98 29,101 23,102 23,96');
  poly('32403e','25,93 29,91 27,98 25,99 23,97');
  box('415053',27,98,2,2);box('d2af62',25,92,1,3);box('838b79',23,98,1,3);
  box('1c2426',26,90,6,4);box('242c2e',30,95,3,3);box('131619',27,101,1,1);
  box('2a3131',25,94,4,4);box('9e885e',24,97,1,2);
  // Follow the shading of each leg in the original at native resolution.
  // Keep the posed outline and its own folds at the knee and boot.
  function fabric(index,rows){
    const leg=layers[index].canvas.getContext('2d');
    const pix=leg.getImageData(0,0,W,H),a=pix.data;
    const cloth=original.getContext('2d').getImageData(0,0,84,181).data;
    for(let k=1;k<rows.length;k++){
      const [y0,x0,end0,v0,u0,width0,m0]=rows[k-1],[y1,x1,end1,v1,u1,width1,m1]=rows[k];
      for(let y=y0;y<y1;y++){
        const mix=(p,q)=>p+(q-p)*(y-y0)/(y1-y0);
        const x=mix(x0,x1),right=mix(end0,end1),v=Math.round(mix(v0,v1));
        for(let j=Math.round(x);j<right;j++){
          const u=Math.round(mix(u0,u1)+Math.max(0,(j-x)/(right-x))*mix(width0,width1));
          const d=4*(y*W+j),r=4*(84*v+u);
          if(!a[d+3]||cloth[r+3]<245||cloth[r]>cloth[r+1]+7)continue;
          for(let ch=0;ch<3;ch++)a[d+ch]+=(cloth[r+ch]-a[d+ch])*mix(m0,m1);
        }
      }
    }
    leg.putImageData(pix,0,0);
  }
  fabric(1,[[108,38,56,97,24,15,.88],[128,36,50,119,24,13,.94],[139,33,48,129,25,11,.7],[144,33,48,136,24,12,.43],[151,34,49,141,25,13,.94],[165,36,49,150,28,10,.94],[175,36,49,159,29,9,.66]]);
  fabric(4,[[108,54,73,107,44,14,.82],[126,55,72,119,44,14,.9],[139,57,72,131,47,11,.84],[145,58,74,135,48,11,.53],[152,62,80,141,51,10,.85],[166,71,85,151,51,10,.93],[178,78,90,161,51,10,.54]]);
  return layers.map(l=>l.canvas);
}
