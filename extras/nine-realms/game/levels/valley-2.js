export default {
  id:'valley-2', area:'valley', name:'Out Like a Cork', w:72, h:18, swim:true, rule:'realm', mech:['burrow'], has:['strike', 'dash', 'glide'],
  line:'What goes in fast comes out faster.',
  map:`
start 3 12
b # 0 13 14 5
pile 9 12 a
b # 18 11 5 7
pile 20 10 a
b o 25 5 4 1
b # 32 7 7 11
nest 34 6
pile 37 6 b
b # 42 15 6 3
pile 44 14 b
b o 49 9 3 1
b # 55 6 17 12
burr b 58 5 6
exit 68 5
do hit 9 12
go 26 4
go 34 6
do hit 37 6
go 50 8
go 57 5
go 68 5
`};
