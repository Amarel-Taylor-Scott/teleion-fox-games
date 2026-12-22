export default {
  id:'1-1', area:'hill', name:'The First Green Day', w:84, h:17, begin:'p', owned:'p', swim:true, has:['strike', 'dash', 'howl'],
  line:'It began in spring, said Lark. Most things do.',
  map:`
start 3 12
b # 0 13 20 4
glyph 14 11 jump
b # 20 10 8 7
glyph 24 7 swim
river 28 13 10 3 1
b # 28 16 10 1
kit 32 15 0
b # 38 11 10 6
glyph 43 8 climb
b # 48 4 14 13
vine 47 4 7
nest 51 3
burr b 54 3 6
b # 62 13 22 4
exit 79 12
go 25 9
go 40 10
go 50 3
go 79 12
`};
