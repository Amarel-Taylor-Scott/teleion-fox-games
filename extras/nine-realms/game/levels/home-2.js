export default {
  id:'home-2', area:'home', name:'Two Plates', w:84, h:18, swim:true, rule:'realm', mech:['pip'], has:['strike', 'dash', 'glide'],
  line:'One for you. One for the one behind you.',
  map:`
start 6 12
b # 0 13 26 5
plate 10 12 d
plate 16 12 d
door d 24 8 2 5
b # 24 0 2 8
b # 26 13 14 5
nest 28 12
b # 40 11 10 7
plate 42 10 e
b o 46 8 3 1
plate 47 7 e
door e 58 6 2 5
b # 58 0 2 6
b # 50 11 34 7
nest 62 10
exit 79 10
go 10 12 - 9
do wait 95
go 16 12 - 9
do wait 3
go 27 12
go 42 10 - 9
do wait 110
go 47 7 - 9
do wait 3
go 61 10
go 79 10
`};
