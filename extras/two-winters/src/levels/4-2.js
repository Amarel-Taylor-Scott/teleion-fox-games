export default {
  id:'4-2', area:'frost', name:'The Humming Cave', w:172, h:24, has:['strike', 'call', 'howl', 'dash', 'glide', 'spirit'],
  cave:true,
  line:'No howl works in here. Something swallows it.',
  map:`
start 3 18
b # 0 0 172 4
b # 0 19 172 5
b h 14 0 74 24
glyph 14 15 hush
b r 30 4 3 15
t . 30 15 3 4
chime 25 18
b . 36 19 11 5
b ~ 36 22 11 2
t x 40 17 3 1
t # 40 18 3 6
n o 40 17 3 1
chime 50 18
t r 56 4 3 15
b # 63 16 6 3
b . 69 19 15 5
b ~ 69 22 15 2
chime 73 12
t o 77 15 4 1
n r 78 4 2 9
nest 88 18
b # 94 5 9 5
b . 95 6 7 3
t . 94 6 1 3
btn t 99 7 d1
b r 104 4 2 10
door d1 104 14 2 5
b r 111 10 8 6
b . 112 11 6 4
b c 113 10 3 1
b o 107 13 3 1
kit 116 14 5
via 112 9
out 112 9
nest 122 18
jet b 127 18 5 0
jet b 132 18 5 50
jet b 137 18 5 100
burr b 142 18 5
icicle b 151 4
icicle b 155 4
spit b 162 18 -1 90
nest 140 18
exit 167 18
go 27 18 t
go 35 18
go 48 18
go 60 18 n
go 66 15
go 85 18
go 90 18 n
do spirit 99 7
go 109 18
go 124 18
go 140 18
go 167 18
`};
