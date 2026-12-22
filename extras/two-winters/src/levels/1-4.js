export default {
  id:'1-4', area:'valley', name:'Howl Hill', w:160, h:24, has:['strike'],
  line:'Somebody very small was calling from behind a stone door.',
  map:`
start 3 18
b # 0 19 96 5
kit 12 18 0 call
glyph 21 15 call
hole 24 18 d1
door d1 28 14 2 5
b r 28 0 2 14
burr b 33 18 6
nest 41 18
gift 45 18 howl
glyph 50 15 howl
b r 53 0 3 19
t . 53 15 3 4
t r 64 0 3 19
b . 70 19 14 5
river 70 21 14 3
nest 88 18
b ~ 96 21 26 3
n o 99 17 4 1
t o 106 16 4 1
n o 113 15 4 1
b # 119 15 41 9
nest 122 14
burr n 128 14 5
spit t 146 14 -1 100
exit 155 14
go 23 18
do call 24 18
go 40 18
go 47 18
go 58 18 t
go 68 18 n
go 86 18
go 95 18
go 101 16
go 108 15
go 121 14
go 155 14
`};
