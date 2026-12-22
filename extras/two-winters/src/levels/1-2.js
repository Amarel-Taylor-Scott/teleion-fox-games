export default {
  id:'1-2', area:'valley', name:'The Old Mill', w:130, h:30, has:[],
  line:'The mill had not turned for years. Then it had not been built yet.',
  map:`
start 4 25
b # 0 26 46 4
b r 20 12 3 11
b r 28 10 18 20
glyph 25 24 wall
b # 0 0 1 30
b o 23 18 2 1
river 46 25 22 2
b # 46 27 22 3
raft n 49 11 4 0 2 220
raft n 57 10 4 3 0 260
crumb t 48 10 3
crumb t 55 9 3
crumb t 62 10 3
b r 68 11 14 19
nest 71 10
chime 78 10
b # 82 26 48 4
b r 88 4 3 19
kit 89 3 1
b r 96 0 3 26
t . 96 23 3 3
b r 105 14 25 16
nest 109 13
burr b 113 13 6
exit 126 13
go 25 25
go 30 9
go 70 10
go 80 10 
go 85 25
go 94 25 t
go 102 25
go 108 13
go 126 13
`};
