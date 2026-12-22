export default {
  id:'valley-4', area:'valley', name:'The Long Burrow', w:88, h:20, swim:true, rule:'realm', mech:['burrow'], has:['strike', 'dash', 'glide'],
  line:'One breath, five piles.',
  map:`
start 3 12
b # 0 13 9 7
pile 6 12 a
b # 14 12 3 8
pile 15 11 a
puff b 20 6
b # 25 11 3 9
pile 26 10 b
b # 36 15 3 5
pile 37 14 b
b o 41 9 3 1
b # 47 10 4 10
pile 49 9 c
b # 58 13 3 7
pile 59 12 c
bee b 63 7 2 200
b # 67 8 4 12
pile 69 7 d
nest 67 7
b # 76 7 12 13
pile 78 6 d
tail 84 6 valley
do hit 6 12
do hit 26 10
do hit 49 9
do hit 69 7
go 84 6
`};
