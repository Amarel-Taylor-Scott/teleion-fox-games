export default {
  id:'3-2', area:'marsh', name:'Grass and Eyes', w:160, h:17, has:['strike', 'call', 'howl', 'dash', 'glide'],
  line:'The owls belonged to somebody. They were looking for noise.',
  map:`
start 3 12
b # 0 13 160 4
b g 9 12 5 1
glyph 11 9 crouch
nest 15 12
b g 23 12 4 1
b g 32 12 4 1
owl b 30 4 20 40 340 13
nest 46 12
n g 57 12 4 1
t g 64 12 4 1
b g 72 12 3 1
owl n 66 4 54 78 260 13
owl t 60 4 54 78 320 13
nest 84 12
b . 90 13 10 2
river 90 15 10 2
b o 108 9 3 1
b g 111 12 3 1
b g 119 12 3 1
owl b 114 3 104 126 240 13
burr b 104 12 3
nest 129 12
hole 131 12 k1
b # 133 8 12 1
b # 133 3 12 1
b # 144 3 1 6
door k1 133 4 1 4
b o 129 10 3 1
kit 139 7 3
out 130 12
exit 155 12
go 16 12
go 25 12
go 34 12
go 47 12
go 59 12
go 73 12
go 85 12
go 102 12
go 129 12
go 155 12
`};
