export default {
  id:'cave-2', area:'cave', name:'Two Turns', w:76, h:20, swim:true, rule:'realm', mech:['beam'], has:['strike', 'dash', 'glide'],
  line:'Hit it once. Look where it went. Hit it again.',
  cave:true,
  map:`
start 3 14
b # 0 0 76 2
b # 0 15 76 5
sun 6 2 0 1
mirror 6 14 0
prism 16 14 d
door d 20 9 2 6
b # 20 2 2 7
nest 25 14
b o 27 11 4 1
sun 29 2 0 1
mirror 29 8 0
mirror 42 8 0
mirror 42 14 0
prism 50 14 e
b o 40 11 5 1
spit b 48 14 -1 130
door e 54 9 2 6
b # 54 2 2 7
nest 58 14
jet b 63 14 4 0
exit 71 14
do hit 6 14
go 25 14
do hit 29 8
do hit 42 8
do hit 42 14
go 58 14
go 71 14
`};
