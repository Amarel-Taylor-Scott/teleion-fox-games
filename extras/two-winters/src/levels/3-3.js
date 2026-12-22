export default {
  id:'3-3', area:'marsh', name:'The Other Fox', w:150, h:24, has:['strike', 'call', 'howl', 'dash', 'glide'],
  line:'One of you stays. One of you walks the other winter.',
  map:`
start 3 18
b # 0 19 150 5
gift 10 18 spirit
glyph 15 15 spirit
b r 24 0 2 14
b % 24 8 2 3
door d1 24 14 2 5
btn b 30 13 d1
burr b 34 18 6
b r 46 0 3 19
t . 46 5 3 3
door d2 46 14 3 5
btn b 54 8 d2
nest 58 18
b # 81 1 10 7
b . 82 2 8 5
t . 81 3 1 3
btn t 87 4 d3
b r 92 0 2 14
door d3 92 14 2 5
b . 97 19 8 5
river 97 21 8 3
b # 108 2 10 7
b . 109 3 8 5
n . 108 4 1 3
btn n 114 5 d4
b r 122 0 2 14
door d4 122 14 2 5
nest 107 18
spit t 140 18 -1 110
burr n 130 18 6
exit 145 18
go 18 18
do spirit 30 13
go 42 18
go 43 18 n
do spirit 54 8
go 60 18
go 76 18 n
do spirit 87 4
go 95 18
go 106 18 t
do spirit 114 5
go 126 18
go 145 18
`};
