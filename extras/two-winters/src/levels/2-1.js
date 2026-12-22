export default {
  id:'2-1', area:'river', name:'Thin Ice', w:170, h:17, has:['strike', 'call', 'howl'],
  line:'The river was singing under the ice.',
  map:`
start 3 12
b # 0 13 18 4
gift 10 12 dash
glyph 15 9 dash
b ~ 18 15 9 2
b # 27 13 12 4
burr b 31 12 5
b ~ 39 15 20 2
raft n 42 13 3 1.5 0 200
raft n 51 13 3 2 0 260 .3
crumb t 41 13 3
crumb t 47 12 3
crumb t 53 12 3
puff b 45 9
b o 48 6 4 1
kit 49 5 4
b # 59 12 40 5
nest 62 11
b # 72 0 24 6
icicle b 78 6
icicle b 84 6
icicle b 90 6
b ~ 99 15 19 2
puff b 107 8
b # 118 12 14 5
nest 121 11
b ~ 132 15 19 2
n o 134 12 4 1
n r 141 0 2 17
t o 145 11 4 1
b # 151 12 19 5
exit 166 11
go 16 12
go 28 12
go 38 12
go 60 11
go 97 11
go 119 11
go 135 11 n
go 146 10 t
go 153 11
go 166 11
`};
