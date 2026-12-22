export default {
  id:'1-2', area:'hill', name:'Thirsty Stones', w:98, h:18, begin:'p', owned:'p', swim:true, has:['strike', 'dash', 'howl'],
  line:'There were stones that remembered summer. You only had to walk past.',
  map:`
start 3 12
b # 0 13 16 5
stone 12 12 s
river 16 13 14 3 0
b # 16 16 14 2
b # 22 0 3 14
p x 22 14 3 2
glyph 5 9 wall
b # 30 13 12 5
bloom s 28 15
stone 33 12 s
flower 35 10 3
flower 38 7 3
b # 42 5 10 13
nest 45 4
stone 49 4 p
b # 52 15 14 3
b x 52 14 14 1
vine 55 2 8
vine 59 2 8
vine 63 2 8
b # 66 6 10 12
nest 68 5
stone 72 5 s
b # 76 16 8 2
bloom s 79 15
b # 84 9 14 9
exit 93 8
go 14 12 s
go 32 12
go 44 4
go 68 5
go 74 5 s
go 86 8
go 93 8
`};
