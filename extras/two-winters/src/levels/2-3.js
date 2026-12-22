export default {
  id:'2-3', area:'river', name:'Under the Snow', w:160, h:30, has:['strike', 'call', 'howl', 'dash'],
  line:'A fox hears a mouse under a yard of snow. A fox jumps.',
  map:`
start 3 11
b # 0 12 24 18
b c 24 12 4 1
glyph 25 7 dive
b # 28 12 52 3
b r 40 0 4 12
b # 24 25 62 5
b # 44 15 8 9
glyph 41 22 crouch
nest 33 24
spit b 70 24 -1 110
burr b 55 24 6
hole 72 24 d1
door d1 76 20 2 5
b # 76 15 2 5
b # 86 10 20 20
nest 90 9
n # 106 10 5 20
t c 106 10 5 1
t c 106 16 5 1
b # 111 10 30 12
b # 106 26 54 4
nest 113 25
jet b 119 25 4 0
jet b 125 25 4 50
jet b 131 25 4 100
spit b 156 25 -1 100
exit 152 25
go 22 11
go 26 24
go 42 24
go 54 24
go 70 24
do call 72 24
go 82 24
go 88 9
go 108 25 t
go 116 25
go 138 25
go 152 25
`};
