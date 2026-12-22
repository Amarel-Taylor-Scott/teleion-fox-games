export default {
  id:'2-2', area:'river', name:'The Weir', w:44, h:64, has:['strike', 'call', 'howl', 'dash'],
  line:'Up, against the water. It is easier when the water stands still.',
  map:`
start 5 59
b # 0 0 2 64
b # 42 0 2 64
b # 2 60 40 4
b # 33 57 9 3
b o 25 54 5 1
b o 17 51 5 1
b # 2 48 12 3
fall 17 26 5 34
nest 5 47
t i 17 45 5 2
t i 25 42 5 2
t i 32 39 4 2
icicle t 29 34
b # 27 33 5 1
b # 37 36 5 3
nest 39 35
raft n 29 30 4 0 2.5 220
raft n 20 28 4 0 2.5 220 .5
b # 2 25 12 3
nest 5 24
t o 16 22 4 1
n o 22 19 4 1
t o 28 16 4 1
n o 34 13 4 1
b r 25 10 6 2
burr b 9 7 6
b r 2 8 20 2
exit 4 7
go 36 56
go 27 53
go 19 50
go 11 47
go 19 44 t
go 27 41 t
go 39 35
go 31 29
go 8 24
go 18 21 t
go 24 18 n
go 30 15 t
go 36 12 n
go 27 9
go 18 7
go 4 7
`};
