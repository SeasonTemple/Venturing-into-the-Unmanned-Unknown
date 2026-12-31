import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const here=new URL('.',import.meta.url);
const read=path=>readFileSync(new URL(path,here),'utf8').replaceAll('\r\n','\n');
const data=(mime,bytes)=>'data:'+mime+';base64,'+Buffer.from(bytes).toString('base64');
function bundle(file){
  return read(file).replace(/from '(.+?\.mjs)'/g,(_,name)=>"from '"+data('text/javascript',bundle(name))+"'");
}
const webp=name=>data('image/webp',readFileSync(new URL(name,here)));
// Keep the playable control on its original two sheets. The approved still
// and motion study are separate review files, never runtime inputs.
const views=new URL('../../.scratch/figure-eight/turn.png',here);
const portrait=new URL('portrait.png',views);
const atlas=existsSync(views)&&existsSync(portrait);
const picture=(id,file)=>'<img hidden id="'+id+'" src="'+data('image/png',readFileSync(file))+'" alt="">';
console.log(atlas?'水弯试玩使用原有的转向和头像贴图。':'未找到完整贴图，使用单向人物对照。换机请运行 node prototypes/field-station/build-together.mjs --restore');
const html=read('bend.html').replace('/*STYLE*/',()=>read('bend.css'))
  .replace('<!--VIEWS-->',atlas?picture('views',views)+picture('portrait',portrait):'')
  .replace('/*MODULE*/',()=>bundle('bend-ui.mjs'))
  .replace('__HERO__',webp('../../site/public/meadow/hero-v04.webp'))
  .replace('__BEND__',webp('water-bend.webp'));
const out=new URL('../../.scratch/output/',here);mkdirSync(out,{recursive:true});
writeFileSync(new URL('bend.html',out),html);
console.log('.scratch/output/bend.html');

// These relative links exist only on the local comparison page.
const references = ['actor-front.png', 'loaded-still-edit01.jpg']
  .every(name => existsSync(new URL('../field-character/' + name, out)));
const reviewFiles = [
  ['bend-study-v3.png', '负重第三稿'],
  ['../figure-eight/head-comparison.png', '头像修订 · 下排'],
  ['../figure-eight/standing/field-station-eight.png', '八向静态稿'],
  ['../figure-eight/motion-11/preview.html', '动作 11 · 独立评审'],
  ['bend-ride.html', '分轮悬架复查'],
];
const reviews = reviewFiles.filter(([path]) => existsSync(new URL(path, out)));
const links = reviews.map(([path, label]) => '<a href="' + path + '">' + label + '</a>').join('');
const review = `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>檐下的人 · 静态对照</title>
<style>body{margin:5vh auto;background:#142427;color:#fff6d8;font:15px/1.7 system-ui;max-width:960px;padding:0 16px}
h1{font:30px serif}p{color:#b9c8bb}section{display:flex;flex-wrap:wrap;gap:22px;align-items:end}
nav{display:flex;gap:8px 22px;flex-wrap:wrap}a{color:#edc17c;text-underline-offset:4px}
figure{margin:0;text-align:center}canvas,img{display:block;margin:12px auto;image-rendering:pixelated}
figure>div{background:#a0b39d;padding:12px 16px}img{height:348px}.ref{height:510px;max-width:100%;object-fit:contain}
</style><h1>檐下的人　/　静态对照</h1>
<p>首页原画决定机位和人物身份。负重第三稿和八向静态稿已通过。动作 11 待评审，水弯试玩仍用先前的步态。</p>
<nav>${links}</nav>
<section><figure><div id="source"></div>首页原画局部</figure><figure><div id="zoom"></div>原画人物独立置景</figure><figure><div id="native"></div>原尺寸 84 × 181</figure>
<figure><div id="field"></div>檐下 1280 宽</figure>
<figure><div id="small"></div>104 像素</figure></section>
${references ? `<section><figure><img src="../field-character/actor-front.png" alt="人物身份原稿">身份原稿</figure>
<figure><div id="aligned"></div>首页站姿</figure>
<figure><div style="padding:0;overflow:hidden;height:348px"><img style="margin:-82px 0 0" class="ref" src="../field-character/loaded-still-edit01.jpg" alt="负重静帧局部"></div>已确认人体观感的负重静帧</figure></section>` : ''}
${references && reviews.length === reviewFiles.length ? '' : '<p>完整对照需要在仓库根目录运行 <code>node prototypes/field-station/build-together.mjs --restore</code>。</p>'}
<script type="module">${read('bend-figure.mjs')}
const hero=new Image();hero.src="${webp('../../site/public/meadow/hero-v04.webp')}";await hero.decode();
for(const [id,h] of [['source',362],['zoom',362],['native',181],['field',121],['small',104],['aligned',348]]){
 if(!document.getElementById(id))continue;
 const c=standing(hero);
 if(id==='source')c.getContext('2d').drawImage(hero,-figure.x,-figure.y);
 c.style.height=h+'px';document.getElementById(id).append(c)
}</script></html>`;
writeFileSync(new URL('bend-figure.html',out),review);
console.log('.scratch/output/bend-figure.html');
