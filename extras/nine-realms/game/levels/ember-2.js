export default {
  id:'ember-2', area:'ember', name:'Before It Dries', w:88, h:18, swim:true, rule:'realm', mech:['wet'], has:['strike', 'dash', 'glide'],
  line:'Nine seconds is a long time, unless you count them.',
  map:`
start 3 12
b # 0 13 6 5
b ~ 6 13 5 2
b # 6 15 5 3
b # 11 13 5 5
nest 13 12
b o 18 11 3 1
b # 24 9 8 9
fire 27 8 9
b o 35 8 3 1
b # 41 9 9 9
fire 44 8 9
b o 53 7 3 1
puff b 59 5
b # 63 9 8 9
fire 66 8 9
b # 74 11 14 7
exit 84 10
do wet 8 13
do hit 27 8
do hit 44 8
do hit 66 8
go 76 10
go 84 10
`};
