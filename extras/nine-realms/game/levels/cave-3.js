export default {
  id:'cave-3', area:'cave', name:'Light Goes Up', w:58, h:26, swim:true, rule:'realm', mech:['beam'], has:['strike', 'dash', 'glide'],
  line:'The best stair in the caverns has no steps.',
  cave:true,
  map:`
start 24 20
b # 0 0 58 2
b # 0 2 2 24
b # 0 21 40 5
sun 30 2 0 1
mirror 30 18 1
mirror 5 18 1
mirror 5 8 0
b o 8 5 5 1
kit 10 4 4
b # 33 8 25 18
nest 36 7
icicle b 43 2
icicle b 48 2
exit 53 7
do hit 30 18
go 8 17
go 6 7
go 14 7
go 35 7
go 53 7
`};
