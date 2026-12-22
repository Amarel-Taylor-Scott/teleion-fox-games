export default {
  id:'1-3', area:'hill', name:'The Summer Door', w:90, h:18, begin:'p', owned:'p', swim:true, has:['strike', 'dash', 'howl'],
  line:'One morning the door to summer stood open.',
  map:`
start 3 12
b # 0 13 18 5
gift 8 12 summer
glyph 13 10 howl
river 18 13 20 3 3
b # 18 16 20 2
b # 26 0 4 14
p x 26 14 4 2
b # 38 10 10 8
nest 41 9
flower 50 9 3
vine 57 1 8
b o 59 2 4 1
kit 61 1 1
flower 65 8 3
b # 70 8 20 10
exit 84 7
go 16 12
go 33 15 s
go 40 9
go 51 8 s
go 66 7 s
go 72 7
go 84 7
`};
