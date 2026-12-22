export default {
  id:'1-1', area:'valley', name:'Last Leaves', w:148, h:17, has:[],
  line:'The dream began behind the house, with the last leaves.',
  map:`
start 4 12
b # 0 13 22 4
b # 22 11 10 6
b # 32 13 8 4
glyph 18 12 jump
b # 40 10 6 7
river 46 15 5 2
b # 51 12 8 5
b # 59 14 17 3
nest 62 13
b o 64 11 3 1
b o 69 8 4 1
chime 72 13
river 76 15 15 2
b # 91 14 57 3
b r 100 0 3 14        // a wall now, a door then
t . 100 10 3 4
chime 107 13
t r 111 0 3 14        // and the other way round
tree n 119 13 10      // a tree now, a sapling then
n o 116 11 3 1
n o 120 8 3 1
b # 124 5 24 12
b # 123 5 1 2
nest 128 4
burr n 134 4 5
exit 144 4
go 30 10
go 43 9
go 53 11
go 74 13
go 93 13
go 105 13
go 114 13
go 117 10
go 121 7
go 126 4
go 144 4
`};
