export default {
  id:'frost-4', area:'frost', name:'White Night', w:156, h:20, swim:true, rule:'realm', mech:['cold'], has:['strike', 'dash', 'glide'],
  line:'Run from light to light. Do not look at the dark.',
  coldSecs:7,
  map:`
start 4 12
b # 0 13 12 7
camp 5 12
b > 10 0 50 20
b i 16 12 6 8
b i 28 11 5 9
b o 38 10 3 1
b # 46 11 10 9
camp 50 10
nest 48 10
crumb b 60 10 3
crumb b 66 9 3
puff b 73 6
b i 78 9 5 11
b # 88 10 10 10
camp 92 9
nest 90 9
b < 98 0 30 20
b # 102 9 4 11
b # 110 8 4 12
burr b 110 7 3
b # 118 10 8 10
b # 130 9 26 11
camp 134 8
tail 150 8 frost
go 10 12
go 48 10
go 80 8
go 91 9
go 120 9
go 134 8
go 150 8
`};
