// The companion is the painted machine in the RIGHT bay, next to the ladder.
// The flat platform by the path is part of the scenery, never the character.
export const vehicle = Object.freeze({x:1654, y:710, width:148, height:174, sole:170, horizon:584});

// Texture space of the original station at 1920 x 1080. Follow both unequal
// aerials, the cable-side box and the wheel arches. Let the ground show through.
const profile = (
  'M20 108V81H22V78H23V71H29V83H32V62H31V56H35V59H37V47H35V39H40V46H39V53H41V59H43V63H39V68H76V64H79V59H82V51H84V40H87V29H88V28H91V30H93V38H90V41H88V49H87V53H91V57H93V62H91V66H94V63H102V65H121V64H135V68H139V69H141V109H135V111H120V114H135V118H132V120H124V123H107V126H116V129H126V132H132V134H137V137H139V157H137V163H134V166H130V168H121V167H117V165H111V167H107V170H100V171H88V169H81V166H78V162H69V166H67V168H65V164H47V165H40V168H36V169H29V166H22V164H18V161H15V156H14V148H16V142H18V138H22V135H27V133H32V130H35V126H38V123H26V121H22V115H20Z '+
  'M44 156V136H46V132H50V127H76V132H79V159H75V157H68V158H63V156Z '+
  'M87 125H100V128H94V130H89V134H87Z'
);

export function placeVehicle(element,x,ground,horizon,near,animate) {
  // Set each shot's near mark to the framing of the station robot. Use the
  // local horizon to project other positions. Never stretch to fit a hitbox.
  const scale=(ground-horizon)/(near-horizon);
  element.style.transition=animate?'left .58s ease-in-out,top .58s ease-in-out,width .58s ease-in-out':'none';
  element.style.width=100*vehicle.width*scale/1920+'%';
  element.style.left=x*100+'%';
  element.style.top=ground*100+'%';
  element.style.transform='translate(-50%,-'+(100*vehicle.sole/vehicle.height)+'%)';
}

export function paintVehicle(canvas,image,gear={},parked=false){
  if(!image.complete||!image.naturalWidth){
    image.addEventListener('load',()=>paintVehicle(canvas,image,gear,parked),{once:true});
    return;
  }
  const {x,y,width,height}=vehicle;
  if(image.naturalWidth!==1920||image.naturalHeight!==1080)throw Error('需要重新校准车身与原稿的接地点');
  canvas.width=width;canvas.height=height;
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  const block=(x,y,w,h,colour)=>{g.fillStyle=colour;g.fillRect(x,y,w,h)};
  const dark='#1b2630',ink='#28363c',green='#4e6868',face='#7c9284',brass='#be8e49',sun='#f6e3a4';
  if(!parked){
    g.save();
    const shadow=(cx,cy,a,b,c)=>{
      g.fillStyle=c;g.beginPath();g.ellipse(cx,cy,a,b,0,0,Math.PI*2);g.fill();
    };
    shadow(82,165,65,8,'#101f2454');
    shadow(35,166,24,4,'#19211ba5');
    shadow(99,169,25,4,'#19211ba5');
    shadow(125,165,16,4,'#17221c8e');
    g.clip(new Path2D(profile),'evenodd');
    g.drawImage(image,x,y,width,height,0,0,width,height);
    g.restore();
  }
  if(gear.record){
    // Recorder fits the outer panel to the right, leaving the ochre lead,
    // rear lamps, central jack and original small white badge unobscured.
    block(126,80,14,23,dark);block(125,78,13,22,ink);
    block(126,78,11,2,'#bcc8a2');block(126,80,10,18,green);
    block(127,82,8,6,dark);block(128,83,6,2,'#c9e3b8');
    block(127,91,5,3,'#323936');block(133,91,2,2,'#efb863');
    block(126,97,11,2,'#785e41');block(130,99,2,5,brass);
    block(120,103,11,2,brass);block(118,102,3,4,ink);
  }
  if(gear.test){
    // Stow the foot under the chassis, away from the axle.
    block(49,121,22,5,dark);block(49,121,20,2,face);
    block(56,125,8,8,ink);block(56,125,2,8,brass);
    block(54,131,12,4,dark);block(54,130,12,2,'#a4b094');
    if(gear.probing){
      block(58,134,5,31,ink);block(58,134,2,30,'#c69858');
      block(54,157,12,3,ink);block(56,160,9,8,green);
      block(50,166,21,4,dark);block(50,166,19,2,'#b59966');
      block(68,157,6,10,ink);block(68,160,10,10,dark);block(70,162,5,6,'#74786a');
      block(70,162,3,3,'#c6b587');
    }
  }
  if(gear.camera){
    // The camera clips between the aerials. It never replaces either of them.
    block(50,62,23,7,dark);block(53,59,15,5,ink);
    block(53,47,16,16,dark);block(52,48,16,13,ink);
    block(50,51,20,9,green);block(52,48,14,2,'#b1bca5');
    block(53,51,12,8,dark);block(55,52,8,6,'#547375');
    block(55,52,5,2,'#b1d9bb');block(66,52,3,2,'#ec9756');
    block(49,58,21,3,'#916639');block(50,58,18,1,'#ddb172');
  }
}
