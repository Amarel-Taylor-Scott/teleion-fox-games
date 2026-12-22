export default {
  id:'frost-3', area:'frost', name:'The Blue Shaft', w:40, h:46, swim:true, rule:'realm', mech:['cold'], has:['strike', 'dash', 'glide'],
  line:'Nine fires, all the way up. Somebody had kept them.',
  map:`
start 5 41
b # 0 0 2 46
b # 38 0 2 46
b # 2 42 36 4
camp 8 41
b o 14 39 4 1
b i 20 36 5 2
b # 28 33 10 2
camp 33 32
nest 31 32
b # 21 24 2 9
b # 27 22 2 8
b # 12 24 9 2
camp 15 23
nest 13 23
b o 5 20 4 1
b i 10 17 4 2
b o 3 14 4 1
kit 3 13 6
b # 17 13 9 2
camp 21 12
nest 19 12
spit b 36 9 -1 130
b i 29 11 4 2
b # 33 10 5 2
b o 28 7 3 1
b # 8 5 17 2
exit 10 4
go 15 38
go 22 35
go 32 32
go 25 21 - 40
go 14 23
go 6 19
go 12 16
go 20 12
go 30 10
go 29 6
go 22 4
go 10 4
`};
