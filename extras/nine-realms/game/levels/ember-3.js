export default {
  id:'ember-3', area:'ember', name:'The Chimney Tree', w:50, h:32, swim:true, rule:'realm', mech:['wet'], has:['strike', 'dash', 'glide'],
  line:'It was hollow all the way up, and it drew like a chimney.',
  map:`
start 4 27
b # 0 0 2 32
b # 48 0 2 32
b # 2 28 5 4
b ~ 7 28 6 2
b # 7 30 6 2
b # 13 28 35 4
b # 20 20 28 2
b # 34 22 2 6
b . 34 22 2 6
b o 15 24 4 1
b # 30 14 2 1
b # 22 11 16 4
fire 26 19 5
nest 31 19
b o 41 17 4 1
b # 38 11 10 4
b . 40 11 5 4
b ~ 34 11 4 2
b # 34 13 4 2
fire 28 10 11
nest 45 10
kit 24 10 2
b # 6 8 11 2
burr b 9 7 4
exit 8 7
do wet 10 28
go 17 23
do hit 26 19
go 32 19
go 42 16
go 46 10
do wet 36 11
do hit 28 10
go 24 10
go 14 7
go 8 7
`};
