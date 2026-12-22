export default {
  id:'cave-1', area:'cave', name:'A Plank of Light', w:74, h:20, swim:true, rule:'realm', mech:['beam'], has:['strike', 'dash', 'glide'],
  line:'Light has no weight. It can still carry a fox.',
  cave:true,
  map:`
start 3 12
b # 0 0 74 2
b # 0 13 17 7
sun 12 2 0 1
mirror 12 12 0
glyph 7 9 mirror
b # 34 14 12 6
nest 36 13
sun 40 2 0 1
mirror 40 13 0
mirror 46 13 0
b # 48 4 26 16
nest 51 3
burr b 56 3 5
exit 69 3
do hit 12 12
go 36 13
do hit 40 13
go 51 3
go 69 3
`};
