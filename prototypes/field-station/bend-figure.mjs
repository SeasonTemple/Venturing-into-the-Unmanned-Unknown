// One standing silhouette sampled directly from hero-v04. The origin of this
// outline is (1200,670) in the painting. Leave room for the ground by the glove.
export const figure = Object.freeze({x:1217,y:681,width:84,height:181});
const outline = [
  'M50 12H54V11H61L67 14V17L70 19V32H69V35H70V38H73L76 42V46L84 51V53L90 58V60L96 66L100 71V75L92 86L86 91V94H82V99L85 101V117H76V144L79 147V191H65V187H68V161H66V156H68V151L64 148V141L61 139V127L59 125V132L56 134L53 142V149L56 155V187H36V184L41 181L44 174L46 172V166L44 164V159H41V146H42V141H40V135H41V120H38V123H34V120L21 118L18 114V108L21 103L26 100V91L28 90V83L30 80V74L33 68V57L37 53L39 46L43 41L47 39V21L50 16Z',
  'M39 83L41 80V87H39V92L36 91V87Z',
].join(' ');
export function standing(hero){
  const c=document.createElement('canvas');
  c.width=figure.width;c.height=figure.height;
  const g=c.getContext('2d');
  g.save();
  g.translate(-17,-11);
  g.clip(new Path2D(outline),'evenodd');
  g.drawImage(hero,-1200,-670);
  g.restore();
  return c;
}
