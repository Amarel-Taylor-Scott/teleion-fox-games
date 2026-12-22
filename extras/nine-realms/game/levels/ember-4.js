export default {
  id:'ember-4', area:'ember', name:'The Fire Front', w:150, h:18, swim:true, rule:'realm', mech:['wet', 'front'], has:['strike', 'dash', 'glide'],
  line:'It was behind him, and it was hungry.',
  front:[12, 1.45],
  map:`
start 3 12
b # 0 13 16 5
b ~ 16 13 5 2
b # 16 15 5 3
b # 21 13 17 5
b # 30 0 3 8
fire 30 12 5
b o 40 11 3 1
b # 46 10 14 8
nest 49 9
burr b 53 9 4
b ~ 60 11 6 2
b # 60 13 6 5
b # 66 10 10 8
b # 71 0 3 5
fire 71 9 5
b o 79 9 3 1
crumb b 85 8 3
crumb b 90 8 3
b # 96 11 6 7
nest 98 10
b ~ 102 12 6 2
b # 102 14 6 4
b # 108 11 20 7
b # 113 0 12 6
fire 114 10 5
fire 122 10 5
b # 133 9 17 9
tail 145 8 ember
do wet 18 13
do hit 30 12
go 41 10
go 51 9
do wet 62 11
do hit 71 9
go 97 10
do wet 105 12
do hit 114 10
do hit 122 10
go 135 8
go 145 8
`};
