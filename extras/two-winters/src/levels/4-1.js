export default {
  id:'4-1', area:'frost', name:'The Long Stair', w:46, h:70, has:['strike', 'call', 'howl', 'dash', 'glide', 'spirit'],
  line:'The mountain had not moved in a hundred years. Everything on it had.',
  map:`
start 5 65
b # 0 0 2 70
b # 44 0 2 70
b # 2 66 42 4
burr b 14 65 8
b # 34 63 10 3
n u 29 42 4 23
b r 36 48 8 2
nest 39 47
t i 26 45 5 1
t i 17 42 5 1
icicle t 28 37
b # 26 36 5 1
b r 2 39 12 2
nest 5 38
puff b 16 35
puff b 19 31
puff b 16 27
b r 21 24 9 2
nest 24 23
crumb b 33 21 3
crumb b 38 18 3
b r 31 15 5 2
spit b 42 14 -1 120
puff b 23 10
b r 2 11 14 2
nest 11 10
exit 4 10
go 37 62
go 38 47
go 28 44 t
go 19 41 t
go 10 38
go 24 23
go 34 20
go 39 17
go 33 14
go 13 10
go 4 10
`};
