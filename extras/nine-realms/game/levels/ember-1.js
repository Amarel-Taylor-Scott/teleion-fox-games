export default {
  id:'ember-1', area:'ember', name:'A Wet Tail', w:76, h:18, swim:true, rule:'realm', mech:['wet'], has:['strike', 'dash', 'glide'],
  line:'Emberwood had started to smoke again. Rowan knew what to do this time.',
  map:`
start 3 12
b # 0 13 10 5
b ~ 10 13 6 2
b # 10 15 6 3
b # 16 13 20 5
glyph 19 9 wet
b # 24 0 4 8
fire 25 12 5
nest 30 12
b ~ 36 13 5 2
b # 36 15 5 3
b # 41 13 35 5
b # 46 0 14 8
fire 47 12 5
fire 57 12 5
burr b 63 12 4
exit 72 12
do wet 13 13
do hit 25 12
go 31 12
do wet 38 13
do hit 47 12
do hit 57 12
go 72 12
`};
