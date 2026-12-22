export default {
  id:'valley-1', area:'valley', name:'Two Ends of a Hole', w:74, h:18, swim:true, rule:'realm', mech:['burrow'], has:['strike', 'dash', 'glide'],
  line:'A leaf pile is a door, if you jump into it nose first.',
  map:`
start 3 12
b # 0 13 24 5
glyph 12 9 burrow
pile 18 12 a
b # 24 4 14 14
pile 27 3 a
nest 32 3
b # 38 13 10 5
pile 44 12 b
b # 48 3 4 15
b # 52 13 22 5
pile 56 12 b
burr b 61 12 4
exit 70 12
do hit 18 12
go 32 3
do hit 44 12
go 60 12
go 70 12
`};
