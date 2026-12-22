export default {
  id:'4-3', area:'frost', name:'Above the Clouds', w:212, h:24, has:['strike', 'call', 'howl', 'dash', 'glide', 'spirit'],
  high:true,
  line:'Up here there is only the wind, and one very big shadow.',
  map:`
start 3 15
b # 0 16 12 8
t o 16 14 4 1
n o 23 12 4 1
t o 30 10 4 1
n o 36 11 3 1
b # 41 12 8 12
nest 44 11
n u 53 3 3 21
t u 61 3 3 21
n u 69 3 3 21
b # 75 8 9 16
nest 78 7
puff b 89 6
puff b 95 6
puff b 101 6
puff b 106 7
b # 110 10 9 14
nest 113 9
t r 122 0 2 24
b o 125 10 4 1
n r 131 0 2 24
b o 134 10 4 1
t r 140 0 2 24
b o 143 10 4 1
b # 149 11 11 13
nest 152 10
b u 164 3 3 21
puff b 172 6
crumb b 176 9 3
crumb b 183 8 3
spit b 193 8 -1 100
b # 189 9 23 15
nest 200 8
exit 206 8
go 17 13 t
go 24 11 n
go 31 9 t
go 43 11
go 54 6 n 40
go 62 6 t 40
go 77 7
go 112 9
go 126 9
go 135 9
go 144 9
go 151 10
go 191 8
go 206 8
`};
