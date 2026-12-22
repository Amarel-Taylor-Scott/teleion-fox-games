// Eight roads in four of our lands. Points are [x, z, height], in metres, driven in order. s values are metres along the road.
// change: what is different on laps 1, 2 and 3. cut: a second way, open only on the laps listed.
export const LANDS={
  valley:{name:'Fox Valley',text:'Golden fields and hay'},river:{name:'Still River',text:'A river that has stopped'},
  marsh:{name:'Firefly Marsh',text:'Dark water, small lights'},cavern:{name:'Crystal Caverns',text:'A country under the country'}};
export const TRACKS=[
  {id:'hay',land:'valley',name:'Hayfield Mile',w:7,hour:'gold',text:'Wide and friendly. The barn doors open on lap 2',
    pts:[[0,0,0],[75,-6,1],[145,-38,3],[172,-105,5],[138,-165,4],[72,-168,2],[28,-210,3],[-38,-232,5],[-102,-196,4],[-112,-128,2],[-72,-80,1],[-88,-28,0],[-60,2,0]],
    cut:{from:0.396,to:0.708,k:[0.25,0.25],laps:[2,3],w:4.2,kind:'barn'},ramps:[[.12,0,7]],change:['The barn is closed','The barn doors are open','Hay bales have rolled onto the road'],bales:[[.13,-2.5],[.47,2.6],[.87,-2.4]]},
  {id:'orchard',land:'valley',name:'Orchard Steps',w:6.4,hour:'dusk',text:'Up through the apple trees and down again. Apples fall on lap 3',
    pts:[[0,0,0],[62,8,2],[118,-18,6],[128,-72,10],[84,-98,13],[36,-84,15],[4,-112,17],[22,-162,18],[78,-184,15],[92,-238,10],[38,-268,7],[-36,-250,5],[-78,-200,6],[-70,-140,7],[-104,-88,5],[-92,-28,2],[-48,-6,0]],
    cut:{from:0.533,to:0.804,k:[0.25,0.25],laps:[1,3],w:3.8,kind:'ladder'},ramps:[[.92,0,6]],change:['The orchard path is open','A cart blocks the orchard path','Apples have fallen. The path is open'],bales:[[.2,2.4],[.66,-2.2],[.9,2]],roll:'apple'},
  {id:'bend',land:'river',name:'Pebble Bend',w:7.4,hour:'dawn',text:'Along the dry river bed. The water comes back on lap 3',
    pts:[[0,0,2],[64,14,1],[126,-8,1.2],[164,-62,1.2],[150,-124,1.2],[96,-150,1.2],[84,-206,1.2],[122,-254,1.4],[92,-306,2],[24,-312,5],[-34,-276,7],[-40,-212,6],[-86,-168,5],[-128,-112,4],[-104,-46,3],[-54,-10,2]],
    loose:[[.16,.55]],cut:{from:0.115,to:0.376,k:[0.25,0.6],laps:[1,2],w:4.6,dip:1.9,kind:'bed',loose:true},ramps:[[.72,0,7]],change:['The river bed is dry. Cut across it','A little water in the bed','The water is back. Stay on the bend'],bales:[[.33,-3],[.48,3]],roll:'log'},
  {id:'dam',land:'river',name:'Beaver Dam',w:6.2,hour:'morning',text:'Up to the dam as big as a house, and over it',
    pts:[[0,0,0],[58,-22,1],[74,-78,4],[36,-116,8],[48,-168,12],[104,-186,16],[152,-152,18],[196,-184,17],[190,-244,13],[132,-268,10],[66,-252,8],[10,-274,6],[-52,-246,5],[-62,-184,4],[-32,-138,3],[-64,-92,2],[-84,-40,1],[-48,-4,0]],
    loose:[[.60,.70]],cut:{from:0.623,to:0.828,k:[0.25,0.4],laps:[2,3],w:3.8,kind:'yard'},ramps:[[.445,0,7]],change:['Logs block the mill yard','The mill yard is clear','Logs have rolled off the dam'],bales:[[.12,2],[.39,-2.2],[.82,2]],roll:'log'},
  {id:'boards',land:'marsh',name:'Lantern Boards',w:6.2,hour:'night',text:'A road of planks. Fireflies light a second one',
    pts:[[0,0,1],[56,10,1],[112,-10,1],[134,-62,1],[98,-104,1],[110,-158,2],[164,-180,3],[176,-236,2],[126,-272,1],[60,-256,1],[24,-208,1],[-30,-198,1],[-78,-232,2],[-128,-202,3],[-124,-142,2],[-76,-104,1],[-90,-46,1],[-52,-8,1]],
    boards:true,cut:{from:0.107,to:0.341,k:[0.6,0.25],laps:[2,3],w:3.9,kind:'planks'},ramps:[[.735,0,6]],mud:[[.06,.1]],change:['One road of planks','Fireflies show a second road','The frogs are awake'],bales:[[.17,2.2],[.6,-2.2],[.88,1.8]],roll:'frog'},
  {id:'reeds',land:'marsh',name:'Reed Maze',w:6.6,hour:'late',text:'Tight turns between tall reeds. The water falls each lap',
    pts:[[0,0,0],[52,-14,0],[92,14,0],[142,2,1],[158,-50,1],[116,-82,0],[60,-78,0],[34,-122,0],[70,-164,0],[130,-162,1],[164,-204,2],[134,-254,2],[72,-248,1],[18,-218,0],[-24,-258,0],[-84,-248,1],[-104,-190,1],[-64,-146,0],[-84,-94,0],[-112,-44,0],[-62,-8,0]],
    mud:[[.29,.35],[.66,.70]],cut:{from:0.739,to:0.894,k:[0.6,0.6],laps:[2,3],w:4,dip:1.1,kind:'ford',mud:true},ramps:[[.565,0,6]],change:['High water covers the ford','The ford is dry enough','Frogs cross the road'],bales:[[.13,2.2],[.48,-2],[.93,2]],roll:'frog'},
  {id:'echo',land:'cavern',name:'Echo Hall',w:7,hour:'cave',text:'Big halls and long jumps. Crystals light the way',
    pts:[[0,0,0],[80,0,2],[138,-34,6],[142,-98,10],[92,-132,12],[28,-126,12],[-14,-164,10],[10,-222,7],[76,-240,4],[136,-218,3],[184,-252,3],[164,-314,2],[92,-326,1],[8,-312,0],[-66,-282,0],[-104,-222,1],[-84,-154,1],[-98,-84,0],[-68,-18,0]],
    cut:{from:0.659,to:0.862,k:[0.25,0.25],laps:[2,3],w:4,kind:'crystal'},ramps:[[.10,0,7],[.54,0,7]],change:['The crystal door is shut','The crystal door has opened','Stones have come down'],bales:[[.21,2.4],[.5,-2.4],[.9,2.2]],roll:'stone'},
  {id:'glass',land:'cavern',name:'Glass Stair',w:6.2,hour:'cave2',text:'Down the glass steps and back up the long ramp',
    pts:[[0,0,14],[54,-16,14],[98,-54,12],[80,-104,9],[28,-108,7],[4,-152,5],[42,-190,3],[100,-178,2],[142,-134,1],[194,-152,0],[204,-212,0],[156,-250,0],[92,-248,1],[36,-268,2],[-28,-254,4],[-72,-208,7],[-62,-150,9],[-96,-104,11],[-94,-44,13],[-50,-8,14]],
    loose:[[.30,.38]],cut:{from:0.567,to:0.796,k:[0.4,0.25],laps:[1,3],w:3.8,kind:'crystal'},ramps:[[.155,0,6],[.47,0,7]],change:['The glass steps are open','The glass steps are shut','The steps are open. Stones have come down'],bales:[[.28,2],[.7,-2.1],[.93,2]],roll:'stone'}
];
export const CUPS=[{id:'acorn',name:'Acorn Cup',tracks:['hay','bend','boards','echo']},{id:'lantern',name:'Lantern Cup',tracks:['orchard','dam','reeds','glass']}];
