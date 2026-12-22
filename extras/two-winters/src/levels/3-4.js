export default {
  id:'3-4', area:'marsh', name:'Lantern Deep', w:180, h:30, has:['strike', 'call', 'howl', 'dash', 'glide', 'spirit'],
  line:'The old lanterns were still warm. Someone had lit them, once, two by two.',
  map:`
start 3 11
b # 0 12 14 18
b ~ 14 28 22 2
puff b 20 8
puff b 26 7
n u 30 4 3 24
b # 36 10 8 20
nest 39 9
b ~ 44 28 24 2
t o 47 9 4 1
n o 54 8 4 1
t u 60 3 3 25
n r 64 5 2 25
b # 68 14 46 16
nest 71 13
b g 79 13 3 1
b g 87 13 3 1
owl b 82 5 74 86 300 14
b r 94 0 2 9
hole 92 13 d1
door d1 94 9 2 5
b # 99 4 8 9
b ~ 114 28 28 2
b u 118 6 3 22
puff b 125 6
puff b 131 6
b u 136 5 3 23
nest 111 13
b # 142 12 38 18
nest 146 11
b r 158 0 2 7
b % 158 2 2 3
door d2 158 7 2 5
btn b 165 5 d2
exit 174 11
go 12 11
go 38 9
go 48 8 t
go 55 7 n
go 70 13
go 80 13
go 88 13
do call 92 13
go 109 13
go 144 11
go 154 11
do spirit 165 5
go 174 11
`};
