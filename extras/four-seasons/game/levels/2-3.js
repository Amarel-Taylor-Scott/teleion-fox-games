export default {
  id:'2-3', area:'river', name:'The Autumn Door', w:100, h:26, begin:'p', owned:'ps', swim:true, has:['strike', 'dash', 'howl'],
  line:'Autumn does not knock. It blows the door open.',
  map:`
start 3 7
b # 0 8 14 18
gift 5 7 autumn
gift 9 7 glide
glyph 12 4 glide
a > 14 0 20 22
b # 34 16 8 10
nest 36 15
leaf a 45 2 4 18 330 0
leaf a 51 2 4 18 330 .5
flower 45 14 3
b # 56 12 10 14
nest 58 11
a > 66 0 20 26
b # 88 14 12 12
exit 95 13
go 12 7
go 37 15
go 58 11
go 64 11
go 90 13
go 95 13
`};
