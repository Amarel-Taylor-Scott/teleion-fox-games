export default {
  id:'2-4', area:'river', name:'Beaver Stairs', w:172, h:20, has:['strike', 'call', 'howl', 'dash'],
  line:'Four hundred beavers built this. A hundred years ago there were two.',
  map:`
start 3 14
b # 0 15 16 5
river 16 17 20 3
t x 22 16 2 1
t x 29 16 2 1
raft n 19 14 3 2 0 220
raft n 28 13 3 2 0 260 .4
b # 36 15 8 5
b ~ 44 17 26 3
n o 47 13 4 1
t o 54 11 4 1
puff b 60 7
n o 63 10 4 1
b # 70 12 18 8
nest 74 11
b w 88 3 4 17
n x 89 2 2 1
b ~ 92 17 31 3
raft n 95 10 4 0 3 260
t i 102 11 6 2
raft n 111 9 4 2 0 240
puff b 119 7
b # 123 13 49 7
nest 126 12
burr b 132 12 6
spit b 152 12 -1 90
puff b 146 8
exit 166 12
go 14 14
go 38 14
go 48 12 n
go 55 10 t
go 64 9 n
go 72 11
go 86 11
go 90 2 t
go 104 10 t
go 124 12
go 166 12
`};
