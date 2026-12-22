export default {
  id:'valley-3', area:'valley', name:'The Badger Roads', w:66, h:28, swim:true, rule:'realm', mech:['burrow'], has:['strike', 'dash', 'glide'],
  line:'Somebody with bigger paws had dug here before.',
  map:`
start 3 8
b # 0 9 40 3
b # 40 9 26 19
pile 10 8 a
b # 0 24 40 4
b # 12 12 3 12
pile 5 23 a
pile 9 23 b
pile 19 23 b
nest 23 23
spit b 38 23 -1 120
b o 28 17 5 1
pile 26 23 c
pile 30 16 c
kit 32 16 0
pile 35 23 d
pile 45 8 d
nest 49 8
burr b 53 8 5
exit 62 8
do hit 10 8
do hit 9 23
go 24 23
do hit 35 23
go 50 8
go 62 8
`};
