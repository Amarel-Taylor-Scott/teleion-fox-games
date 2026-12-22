// The page has its own rule for svg paths, so colours are written as styles.
// Small drawings for spaces, items and signs. All drawn for this game. 24 by 24, plain shapes.
const I=(s)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`,f=(d,c,x='')=>`<path d="${d}" style="fill:${c};stroke:none;${x.replace(/([\w-]+)="([^"]*)"/g,'$1:$2;')}"/>`,l=(d,c='#2a1a10',w=1.8)=>`<path d="${d}" style="fill:none;stroke:${c};stroke-width:${w}" stroke-linecap="round" stroke-linejoin="round"/>`,o=(x,y,r,c,s='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${s}/>`;
const STAR='M12 1.800l3.200 6.700 7.300.900-5.400 5 1.400 7.300L12 18.100l-6.500 3.600 1.400-7.300-5.400-5 7.300-.900z';
const die=(x,y,s,P,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-s}" y="${-s}" width="${2*s}" height="${2*s}" rx="${s*.35}" style="fill:#fff8ea;stroke:#b3381c;stroke-width:1"/>${P.map(([a,b])=>o(a*s*.5,b*s*.5,s*.19,'#b3381c')).join('')}</g>`;
const paw=c=>`<ellipse cx="12" cy="15.500" rx="5.200" ry="4.600" fill="${c}"/><ellipse cx="5" cy="10.500" rx="2" ry="2.700" fill="${c}"/><ellipse cx="9.500" cy="6.300" rx="2.100" ry="2.900" fill="${c}"/><ellipse cx="14.500" cy="6.300" rx="2.100" ry="2.900" fill="${c}"/><ellipse cx="19" cy="10.500" rx="2" ry="2.700" fill="${c}"/>`;
const D={
  star:f(STAR,'#ffe08a','stroke="#c98a12" stroke-width="1.200" stroke-linejoin="round"'),
  coin:o(12,12,9.5,'#f2b52e','stroke="#a86d0c" stroke-width="1.400"')+o(12,12,6,'#ffe08a')+`<g transform="translate(6.600 6.300) scale(.45)">${paw('#c98a12')}</g>`,
  dice:die(8.500,14,6.500,[[-1,-1],[1,1],[0,0]],-10)+die(17,7.500,5,[[-1,-1],[1,1],[-1,1],[1,-1]],14),
  twin:die(7,16,5.200,[[0,0]],-8)+die(17,15.500,5.200,[[-1,-1],[1,1]],8)+die(12,6.500,5.200,[[-1,-1],[1,1],[0,0]]),
  careful:paw('#8fd0ff'),paw:paw('#ffb35f'),
  spring:l('M7 20h10M7.500 17.500l9-2.500-9-2.500 9-2.500-9-2.500','#b9cfc2',2.200)+f('M12 1l5 6H7z','#ffb35f'),
  map:f('M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2z','#f3e0b0','stroke="#8a6540" stroke-width="1.200" stroke-linejoin="round"')+l('M5 15c2-4 5 1 7-3','#c0503a',1.500)+`<g transform="translate(12 5.500) scale(.36)">${f(STAR,'#e8a010')}</g>`,
  swap:l('M4 8h13M13 4l4 4-4 4','#ffd98a',2.400)+l('M20 16H7M11 12l-4 4 4 4','#8fd0ff',2.400),
  honey:f('M5 9h14l-1 10a3 3 0 0 1-3 2.600H9A3 3 0 0 1 6 19z','#f0a020')+f('M6 9c0 4 2 5 3 5s1.500 3 3 3 1.500-4 3-4 3-1 3-4z','#ffd25a')+f('M4.500 5h15v4h-15z','#f3e6c9','stroke="#a07a40" stroke-width="1"'),
  leaf:f('M1.500 13C3 5.500 8 2.500 12 2.500S21 5.500 22.500 13c-2-1.600-4-1.600-5.500 0-1.700-1.700-3.300-1.700-5 0-1.700-1.700-3.300-1.700-5 0-1.500-1.600-3.500-1.600-5.500 0z','#6fc05a')+l('M12 3v16c0 3-4 3-4 .500','#3f7a34',1.800),
  basket:l('M5 11C5 3 19 3 19 11','#c08a4a',2)+o(8.500,10,2.400,'#d8405a')+o(12.500,9,2.600,'#7a72e0')+o(16,10,2.300,'#d8405a')+f('M3 11h18l-2.500 9.500h-13z','#d9a660')+l('M4.500 14.500h15M5.500 17.700h13','#a8743a',1.200),
  wind:f('M12 2.500c4 0 5.500 3.500 5.500 8 0 4 2 5 2 6.500h-15c0-1.500 2-2.500 2-6.500 0-4.500 1.500-8 5.500-8z','#cfe6ff')+o(12,19.800,2.200,'#ffd25a')+l('M9 9c2-1.500 4 1.500 6 0M9 12.500c2-1.500 4 1.500 6 0','#5a8fc0',1.400),
  lure:l('M5 21L13 4l6 4v3','#a8743a',2)+l('M19 11v2','#e8dcc0',1.200)+`<g transform="translate(13 11.500) scale(.5)">${f(STAR,'#ffe08a')}</g>`,
  tail:f('M4 20C3 13 7 11 10 8c2-2 3-5 7-6 4 2 5 7 2 11-3 4.500-8 8-15 7z','#f2782e')+f('M17 2c4 2 5 7 2 11-1-2-4-1.500-5.500-4C13 6 15 3 17 2z','#fff4dd'),
  nose:f('M4 8c3-3 13-3 16 0 1 5-4 11-8 11S3 13 4 8z','#8a5a50')+o(8.500,11,1.500,'#0c0808')+o(15.500,11,1.500,'#0c0808')+l('M8 7.700c2-1 4-1 5 0','#d8b0a0',1.300),
  luck:[[8,8],[16,8],[8,16],[16,16]].map(([x,y])=>o(x,y,4.600,'#7fe07a')).join('')+o(12,12,2,'#fff4dd'),
  race:l('M5 22V3','#d9a660',2)+f('M6 3h14l-3.500 4.500L20 12H6z','#ff8a5a'),
  crown:f('M2.500 7l5 4.500L12 4l4.500 7.500 5-4.500-2 12h-15z','#ffd25a','stroke="#c98a12" stroke-width="1.200" stroke-linejoin="round"'),
  frog:`<ellipse cx="12" cy="14.500" rx="10" ry="7.500" fill="#6fbf4a"/>`+o(6.500,7,3.800,'#6fbf4a')+o(17.500,7,3.800,'#6fbf4a')+o(6.500,7,2.400,'#fff8dc')+o(17.500,7,2.400,'#fff8dc')+o(6.900,7.300,1.200,'#1b2b17')+o(17.100,7.300,1.200,'#1b2b17')+l('M6 15.500c3 3.500 9 3.500 12 0','#2f6a24',1.500)
};
const SP={home:['#ff9d3c',f('M12 4l8 7h-2.500v8h-11v-8H4z','#fff4dd')],plain:['#dfe8e2',o(12,12,2.500,'#a9bdb2')],spot:['#fff0b8',l(STAR.replace('1.800','1.800'),'#d9a020',1.600)],coin:['#f2b52e',o(12,12,6,'#ffe9a0','stroke="#b87a10" stroke-width="1.500"')],
  thorn:['#c0405a',f('M12 3l2 6 6-2-3.500 5 3.500 5-6-2-2 6-2-6-6 2 3.500-5L4 7l6 2z','#3a1420')],gift:['#f08ab8',f('M5 9h14v11H5z','#3d74c4')+f('M4 7h16v3.500H4z','#5a94e4')+f('M10.700 7h2.600v13h-2.600z','#ffd25a')+l('M12 7C8 2 6 6 12 7c6-1 4-5 0 0','#ffd25a',1.600)],
  luck:['#2f9a50',`<g transform="translate(3.600 3.600) scale(.7)">${D.luck}</g>`],duel:['#e0563a',l('M6 6l12 12M18 6L6 18','#fff4dd',3)],shop:['#2f8fd0',f('M7 9c-4 5-3 11 5 11s9-6 5-11z','#f3d9a0')+f('M8.500 4h7L14 8.500h-4z','#f3d9a0')+l('M8.500 8.700h7','#c0503a',1.800)],
  warp:['#8a4fd8',l('M12 12c1-2 4 0 2.500 2.500S8 16 8 12s5-6.500 9-3.500 2 9.500-3 10.500','#ffe9a0',1.800)],mud:['#6b4a2e',`<ellipse cx="12" cy="14" rx="7.500" ry="4.500" fill="#a8825a"/>`+o(8,9,1.800,'#a8825a')+o(16,8,1.300,'#a8825a')],secret:['#dfe8e2',l('M9 9c0-5 7-4.500 6.500-.500-.300 2.500-3.500 2.500-3.500 5.500','#7a9088',2)+o(12,18,1.400,'#7a9088')]};
export const icon=k=>I(D[k]??'');
export const spaceIcon=k=>I(o(12,12,11.500,SP[k][0],'stroke="#6f7f86" stroke-width="1"')+`<g transform="translate(2.400 2.400) scale(.8)">${SP[k][1]}</g>`);
